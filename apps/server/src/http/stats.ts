
import processStats from 'process-stats';

const proc = processStats();

export class ProcessRoute {

  static setup(fastify: any, { getTickProfile }: { getTickProfile: () => any }) {
    fastify.get('/debug/process', async (req, res) => {
      res.send(proc());
    });

    // aggregated game loop timings from the last reporting window
    fastify.get('/debug/ticks', async (req, res) => {
      res.send(getTickProfile() ?? { message: 'No tick profile reported yet.' });
    });
  }

}
