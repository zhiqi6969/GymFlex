require('dotenv').config();
const { connect, isIP } = require('node:net');

function mysqlOptions(defaultUser = 'gymflex_stripe_app') {
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, NODE_ENV } = process.env;
  const allowPublicKeyRetrieval = NODE_ENV === 'development'
    && (DB_HOST === '127.0.0.1' || DB_HOST === 'localhost');

  const host = DB_HOST || '127.0.0.1';
  const port = Number(DB_PORT || 3306);
  const options = {
    host,
    port,
    user: DB_USER || defaultUser,
    password: DB_PASSWORD || '',
    allowPublicKeyRetrieval,
    ssl: allowPublicKeyRetrieval ? undefined : {
      rejectUnauthorized: true,
      verifyIdentity: true
    }
  };

  if (options.ssl && isIP(host)) {
    options.stream = () => {
      const socket = connect({ host, port, noDelay: true, keepAlive: true });
      // MySQL2 omits SNI for IP addresses. Older Node versions need the
      // socket host to check the certificate against the configured IP.
      socket._host = host;
      return socket;
    };
  }

  return options;
}

module.exports = mysqlOptions;
