const oracledb = require('oracledb');
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

const dbConfigs = {
  VTEL: {
    user: process.env.VTEL_USER,
    password: process.env.VTEL_PASS,
    connectString: process.env.VTEL_CONNECT_STRING
  },
  VNP: {
    user: process.env.VNP_USER,
    password: process.env.VNP_PASS,
    connectString: process.env.VNP_CONNECT_STRING
  },
  MBF: {
    user: process.env.MBF_USER,
    password: process.env.MBF_PASS,
    connectString: process.env.MBF_CONNECT_STRING
  }
};

const pools = {};

async function getConnection(site) {
  if (!pools[site]) {
    pools[site] = await oracledb.createPool(dbConfigs[site]);
  }
  return pools[site].getConnection();
}

module.exports = { getConnection };
