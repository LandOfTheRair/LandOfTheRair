import 'reflect-metadata';

import { parentPort } from 'worker_threads';

import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import fastify from 'fastify';

import { omitBy } from 'lodash';
import uuid from 'uuid/v4';

import {
  GameAction,
  GameServerEvent,
  GameServerResponse,
} from '@lotr/interfaces';
import { dbConnect } from '@lotr/db';
import { consoleError, consoleLog } from '@lotr/logger';
import { clientIp, rawJSONStringify } from '@lotr/shared';
import * as WebSocket from 'ws';
import * as HTTPRoutes from '../http';
import { workerFatal } from './logging';

// login and register carry the username being claimed, everything else acts as the socket's own account
function isAuthAttempt(type: GameServerEvent): boolean {
  return type === GameServerEvent.Login || type === GameServerEvent.Register;
}

export class WebsocketWorker {
  private sockets: Record<string, any> = {};

  private wsServer: WebSocket.Server;

  // most recent tick profile summary posted by the game loop worker
  private lastTickProfile: any = null;

  async start() {
    consoleLog('NET:Init', 'Starting network handler...');

    // set up IPC
    parentPort?.on('message', (msg) => {
      if (msg.__ready) {
        consoleLog('NET:Init', 'Starting API server...');
        this.setup().catch((e) => workerFatal('NET:Setup', e));
        return;
      }

      if (msg.__tickProfile) {
        this.lastTickProfile = msg.__tickProfile;
        return;
      }

      this.handleMessage(msg);
    });

    process.on('unhandledRejection', (error) => {
      consoleError('NET:UR', error as Error);
    });

    process.on('uncaughtException', (error) => {
      consoleError('NET:UE', error);
    });
  }

  public async setup() {
    // set up DB
    await dbConnect('NET');
    // set up HTTP
    const app = fastify();

    app.setErrorHandler(
      (error: Error & { statusCode?: number }, req, reply) => {
        if ((error.statusCode ?? 500) >= 500) {
          consoleError(
            'NET:HTTP',
            error,
            `${req.method} ${req.url.split('?')[0]}`,
          );
        }

        reply.send(error);
      },
    );

    if (process.env.NODE_ENV === 'production') {
      // awaited so the limiter's route hook exists before the routes are added
      await app.register(rateLimit, {
        max: 60,
        timeWindow: 15 * 1000,
        keyGenerator: (req) => clientIp(req.headers['x-forwarded-for'], req.ip),
      });

      app.register(cors, {
        origin: [/\.rair\.land$/],
      });
    } else {
      app.register(cors);
    }

    consoleLog('NET:Setup', 'Initializing API routes...');
    const promises = Object.values(HTTPRoutes).map(
      async (route) =>
        await route.setup(app, {
          broadcast: (data) => this.broadcast(data),
          sendToGame: (data) => this.sendInternalToGame(data),
          getTickProfile: () => this.lastTickProfile,
        }),
    );

    await Promise.all(promises);

    const listening = app.listen({
      port: process.env.PORT ? +process.env.PORT : 6975,
      host: process.env.BIND_ADDR || '127.0.0.1',
    });

    // set up WS
    const wsServer = new WebSocket.Server({
      server: app.server,
      // client messages are short text, and the ws default would buffer 100 MiB per message
      maxPayload: 64 * 1024,
      // a small zlib window and buffer keep each socket's compression state near 0.25 MB
      perMessageDeflate: {
        serverMaxWindowBits: 12,
        zlibDeflateOptions: { memLevel: 5 },
      },
    });
    app.ready().then(() => {
      consoleLog('NET:Ready', 'WS server is ready for connections.');
    });

    this.wsServer = wsServer;

    // prevent disconnects by doing a heartbeat
    // wsServer.startAutoPing(20000);

    wsServer.on('connection', (socket: any, req: any) => {
      socket.uuid = uuid();
      socket.isAlive = true;

      socket.ip = clientIp(
        req.headers['x-forwarded-for'],
        req.socket.remoteAddress,
      );

      this.sockets[socket.uuid] = socket;

      socket.on('pong', () => {
        socket.isAlive = true;
      });

      socket.on('message', (msg) => {
        try {
          this.emit(socket, JSON.parse(msg as string));
        } catch (e) {
          consoleError('NET:JSONParse', e as Error, msg.toString());
        }
      });

      socket.on('close', (code: number, reason: Buffer) => {
        delete this.sockets[socket.uuid];

        if (code !== 1000 && code !== 1001) {
          consoleLog(
            'NET:SocketClose',
            `${socket.username ?? socket.uuid} closed with ${code} ${reason.toString()}`,
          );
        }

        if (socket.username) {
          this.emit(socket, {
            type: GameServerEvent.Logout,
            username: socket.username,
          });
          this.emit(socket, {
            type: GameServerEvent.QuitGame,
            username: socket.username,
          });
        }
      });

      socket.on('error', (err) => {
        const ignoredMessages = ['Max payload size exceeded'];

        if (ignoredMessages.includes(err.message)) return;

        consoleError('NET:Socket', err, socket.username ?? socket.uuid);
      });
    });

    wsServer.on('error', (err) => {
      consoleError('NET:WSServer', err);
    });

    this.watchForDeadConnections();

    await listening;
    consoleLog(
      'NET:Ready',
      `Started HTTP server on port ${process.env.PORT || 6975}.`,
    );
  }

  private watchForDeadConnections() {
    setInterval(() => {
      this.wsServer.clients.forEach((socket: any) => {
        if (socket === (this.wsServer as any)) return;

        if (!socket.isAlive) return socket.terminate();

        socket.isAlive = false;
        socket.ping(() => {});
      });
    }, 30000);
  }

  // send to game loop
  private emit(socket, data) {
    // do some rate limiting so people don't spam the server
    if (
      data.type === GameServerEvent.DoCommand ||
      data.type === GameServerEvent.BugReport
    ) {
      if (!socket.cooldown) socket.cooldown = Date.now() + 100;
      if (!socket.sends) socket.sends = 0;

      // you can send 5 commands every 100ms
      if (socket.sends > 5 && socket.cooldown > Date.now()) return;

      if (Date.now() > socket.cooldown) {
        socket.sends = 0;
        socket.cooldown = Date.now() + 100;
      }

      socket.sends++;
    }

    if (data.type === GameServerEvent.Logout) {
      if (!socket.username) return;

      this.sendToGame(socket, {
        type: GameServerEvent.Logout,
        username: socket.username,
      });
      delete this.sockets[socket.username];
      delete socket.username;
      return;
    }

    // one attempt at a time, the same as when the socket was tagged on arrival
    if (isAuthAttempt(data.type)) {
      if (socket.username || socket.authPending) return;
      if (data.username) socket.authPending = true;
    }

    if (data.type === GameServerEvent.Login && data.username) {
      // the game logs out the other session only once the password checks out
      data.replacesSession = !!this.sockets[data.username];
    }

    this.sendToGame(socket, data);
  }

  // called when the game confirms a login, so a failed attempt can't claim a username or kick anyone
  private claimUsername(socket, username: string) {
    const oldSocket = this.sockets[username];
    if (oldSocket && oldSocket !== socket) {
      this.sendToSocket(oldSocket, {
        action: GameAction.Logout,
        manualDisconnect: true,
        kick: true,
      });

      oldSocket.username = null;
      oldSocket.close(1008, 'disconnected from another login location');
    }

    socket.username = username;
    this.sockets[username] = socket;
  }

  // a socket that closed mid-login had no username to log out on close, so the game would keep a ghost session
  private logoutClosedLogin(socketId: string, data) {
    const username = data.account?.username;
    if (data.type !== GameServerResponse.Login || !username) return;

    this.sendToGame(
      { uuid: socketId, username },
      { type: GameServerEvent.Logout },
    );
  }

  private sendInternalToGame(data) {
    parentPort?.postMessage({
      target: 'gameloop',
      socketId: '★System',
      socketIp: '★System',
      username: '★System',
      ...data,
      __internal: true,
    });
  }

  // the game trusts these fields, so they come last where client data can't override them
  private sendToGame(socket, data) {
    // __ keys are worker control flags, which a client must never set
    const clientData = omitBy(data, (_, key) => key.startsWith('__'));

    parentPort?.postMessage({
      ...clientData,
      target: 'gameloop',
      socketId: socket.uuid,
      socketIp: socket.ip,
      username: isAuthAttempt(data.type) ? data.username : socket.username,
    });
  }

  // emit message directly to socket
  private sendToSocket(socket, data) {
    const sendMessage = rawJSONStringify(data);
    socket.send(sendMessage, { compress: true });
  }

  // broadcast to all sockets
  private broadcast(data) {
    if (!this.wsServer) return;

    const sendMessage = JSON.stringify(data);
    this.wsServer.clients.forEach((socket) => {
      if (
        socket === (this.wsServer as any) ||
        socket.readyState !== WebSocket.OPEN
      ) {
        return;
      }
      socket.send(sendMessage);
    });
  }

  private handleMessage({ socketId, ...data }) {
    // if there is no id specified, we broadcast the data to everyone
    if (!socketId) {
      this.broadcast(data);
      return;
    }

    // look up the socket by id or username
    const socket = this.sockets[socketId];
    if (!socket) {
      this.logoutClosedLogin(socketId, data);
      return;
    }

    if (data.type === GameServerResponse.Login && data.account?.username) {
      this.claimUsername(socket, data.account.username);
    }

    if (
      data.type === GameServerResponse.Login ||
      data.type === GameServerResponse.Error
    ) {
      delete socket.authPending;
    }

    this.sendToSocket(socket, data);
  }
}
