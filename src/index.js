const env = require('./config/env');
const logger = require('./config/logger');
const bot = require('./bot');
const { scheduleJobs } = require('./jobs');

async function main() {
  if (env.BOT_WEBHOOK_URL) {
    await bot.launch({
      webhook: { domain: env.BOT_WEBHOOK_URL, port: env.PORT },
    });
    logger.info(`[bot] launched via webhook at ${env.BOT_WEBHOOK_URL}`);
  } else {
    await bot.launch();
    logger.info('[bot] launched via long polling');
  }

  scheduleJobs(bot);
  logger.info('[app] StakeDX bot is up. Everything is managed via Telegram — no separate API/dashboard.');

  process.once('SIGINT', () => {
    logger.info('SIGINT received, shutting down...');
    bot.stop('SIGINT');
    process.exit(0);
  });
  process.once('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down...');
    bot.stop('SIGTERM');
    process.exit(0);
  });
}

main().catch((err) => {
  logger.error(`[fatal] ${err.stack || err.message}`);
  process.exit(1);
});
