import 'reflect-metadata';

import { parentPort } from 'worker_threads';

import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import fastify from 'fastify';

import uuid from 'uuid/v4';

import { GameAction, GameServerEvent } from '@lotr/interfaces';
import { consoleError, consoleLog } from '@lotr/logger';
import * as WebSocket from 'ws';
import { Database } from '../helpers';
import * as HTTPRoutes from '../http';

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
        this.setup();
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
    const database = new Database();
    await database.tryConnect('NET');
    // set up HTTP
    const app = fastify();

    if (process.env.NODE_ENV === 'production') {
      app.register(rateLimit, {
        max: 10,
        timeWindow: 15 * 1000,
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
          database,
          broadcast: (data) => this.broadcast(data),
          sendToGame: (data) => this.sendInternalToGame(data),
          getTickProfile: () => this.lastTickProfile,
        }),
    );

    await Promise.all(promises);

    app.listen(
      {
        port: process.env.PORT ? +process.env.PORT : 6975,
        host: process.env.BIND_ADDR || '127.0.0.1',
      },
      (err: any) => {
        if (err) throw err;

        consoleLog(
          'NET:Ready',
          `Started HTTP server on port ${process.env.PORT || 6975}.`,
        );
      },
    );

    // set up WS
    const wsServer = new WebSocket.Server({
      server: app.server,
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

      const ip = req.headers['x-forwarded-for']
        ? req.headers['x-forwarded-for'].split(/\s*,\s*/)[0]
        : req.socket.remoteAddress;
      socket.ip = ip;

      this.sockets[socket.uuid] = socket;

      socket.on('pong', () => {
        socket.isAlive = true;
      });

      socket.on('message', (msg) => {
        try {
          this.emit(socket, JSON.parse(msg as string));
        } catch (e) {
          consoleError('NET:JSONParse', msg);
          consoleError('NET:JSONParse', e as Error);
        }
      });

      socket.on('close', () => {
        delete this.sockets[socket.uuid];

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

        /* not sure if I care about any of these at all, really
        if (code !== 1001 && code !== 1000 && code !== 5000) {
          console.info('[Socket DC]', code, reason);
        }
        */
      });

      socket.on('error', (err) => {
        const ignoredMessages: string[] = [];

        if (ignoredMessages.includes(err.message)) return;

        consoleError('NET:Socket', err);
      });
    });

    wsServer.on('error', (err) => {
      consoleError('NET:WSServer', err);
    });

    this.watchForDeadConnections();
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
    if (data.type === GameServerEvent.Register && socket.username) {
      return;
    }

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
      this.sendToGame(socket, {
        type: GameServerEvent.Logout,
        username: socket.username,
      });
      delete this.sockets[socket.username];
      delete socket.username;
      return;
    }

    if (data.type === GameServerEvent.Register && data.username) {
      socket.username = data.username;
    }

    if (data.type === GameServerEvent.Login && data.username) {
      if (socket.username) return;

      // if we are already logged in somewhere else, we kick them
      const oldSocket = this.sockets[data.username];
      if (oldSocket) {
        this.sendToSocket(oldSocket, {
          action: GameAction.Logout,
          manualDisconnect: true,
          kick: true,
        });
        this.sendToGame(oldSocket, {
          type: GameServerEvent.Logout,
          username: data.username,
        });

        oldSocket.username = null;
        delete this.sockets[data.username];

        oldSocket.close(1008, 'disconnected from another login location');
      }

      socket.username = data.username;
      this.sockets[data.username] = socket;
    }

    this.sendToGame(socket, data);
  }

  private sendInternalToGame(data) {
    parentPort?.postMessage({
      target: 'gameloop',
      socketId: '★System',
      socketIp: '★System',
      username: '★System',
      ...data,
    });
  }

  private sendToGame(socket, data) {
    parentPort?.postMessage({
      target: 'gameloop',
      socketId: socket.uuid,
      socketIp: socket.ip,
      username: socket.username,
      ...data,
    });
  }

  private transformData(data) {
    return JSON.stringify(data);
  }

  // emit message directly to socket
  private sendToSocket(socket, data) {
    const sendMessage = this.transformData(data);
    socket.send(sendMessage, { compress: true });
  }

  // broadcast to all sockets
  private broadcast(data) {
    if (!this.wsServer) return;

    const sendMessage = this.transformData(data);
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
    if (!socket) return;

    this.sendToSocket(socket, data);
  }
}
