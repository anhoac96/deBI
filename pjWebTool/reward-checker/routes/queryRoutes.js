const express = require('express');
const router = express.Router();
const { Parser } = require('json2csv');
const { getConnection } = require('../db/dbConnections');
const { buildWhereClause } = require('../utils/queryHelper');

const sites = ['VTEL', 'VNP', 'MBF'];

async function querySite(site, params) {
  const conn = await getConnection(site);
  const { where, binds } = buildWhereClause(params);

  const sql = `
    SELECT TO_CHAR(a.CREATED_AT,'dd/mm/yyyy hh24:mi:ss') AS CREATED_AT,
           a.DRAW_ID, t.VT_ID1, b.PHONE_NUMBER, t.GAME_TYPE,
           a.REWARD_STATUS, a.REWARD_PAYMENT_CHANNEL, a.WINNING_AMOUNT
    FROM WINNING_RESULT a
    JOIN TICKET t ON a.TICKET_ID = t.ID
    JOIN CUSTOMER_ACCOUNT b ON t.CUSTOMER_ACCOUNT_ID = b.ID
    ${where}
    ORDER BY a.CREATED_AT ASC
  `;
  const result = await conn.execute(sql, binds);
  await conn.close();
  return result.rows.map(r => ({ ...r, SITE: site }));
}

router.get('/menus', (_,res) => res.json([{ id:'checkReward', name:'Tra cứu trúng thưởng' }]));

router.post('/check-reward', async (req, res) => {
  try {
    const { dbName, ...params } = req.body;
    const draws = params.draws ? params.draws.split(',').map(d=>d.trim()) : [];
    const qParams = { ...params, draws };
    const targets = dbName === 'all' ? sites : [dbName];
    const allRows = (await Promise.all(targets.map(s=>querySite(s,qParams)))).flat();
    res.json({ success: true, rows: allRows });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

router.get('/download-csv', async (req, res) => {
  try {
    const { dbName, ...params } = req.query;
    const draws = params.draws ? params.draws.split(',').map(d=>d.trim()) : [];
    const parseArr = v => { try { return JSON.parse(v); } catch { return []; } };
    const qParams = { 
      ...params, 
      draws, 
      channel: parseArr(params.channel), 
      rewardStatus: parseArr(params.rewardStatus), 
      gameType: parseArr(params.gameType)
    };
    const targets = dbName === 'all' ? sites : [dbName];
    const allRows = (await Promise.all(targets.map(s=>querySite(s,qParams)))).flat();

    if (!allRows.length) return res.status(400).send('Không có dữ liệu để xuất CSV');
    const csv = new Parser({ fields: Object.keys(allRows[0]) }).parse(allRows);
    const date = new Date().toISOString().slice(0,10);
    res.setHeader('Content-Disposition', `attachment; filename="DANH_SACH_TRA_THUONG_${date}.csv"`);
    res.setHeader('Content-Type', 'text/csv;charset=utf-8');
    res.send(csv);
  } catch (err) {
    res.status(500).send('Error: ' + err.message);
  }
});

module.exports = router;
