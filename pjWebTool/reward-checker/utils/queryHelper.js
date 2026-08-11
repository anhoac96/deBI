function buildWhereClause(params) {
  let where = 'WHERE 1=1';
  const binds = {};
  const { phone, vtId1, fromDate, toDate, channel, draws, rewardStatus, gameType } = params;

  if (phone) { where += ' AND b.PHONE_NUMBER = :phone'; binds.phone = phone; }
  if (vtId1) { where += ' AND t.VT_ID1 = :vtId1'; binds.vtId1 = vtId1; }
  if (fromDate) { where += ' AND a.CREATED_AT >= TO_DATE(:fromDate, \'YYYY-MM-DD\')'; binds.fromDate = fromDate; }
  if (toDate) { where += ' AND a.CREATED_AT <= TO_DATE(:toDate, \'YYYY-MM-DD\')'; binds.toDate = toDate; }

  if (channel?.length) {
    where += ` AND (${channel.map((_,i)=> channel[i]==='VNT' ? 'a.REWARD_PAYMENT_CHANNEL LIKE :ch'+i : 'a.REWARD_PAYMENT_CHANNEL = :ch'+i).join(' OR ')})`;
    channel.forEach((ch,i)=> binds['ch'+i] = ch==='VNT'?`%${ch}%`:ch);
  }

  if (draws?.length) {
    where += ` AND a.DRAW_ID IN (${draws.map((_,i)=>':d'+i).join(',')})`;
    draws.forEach((d,i)=> binds['d'+i] = d);
  }

  if (rewardStatus?.length) {
    where += ` AND a.REWARD_STATUS IN (${rewardStatus.map((_,i)=>':rs'+i).join(',')})`;
    rewardStatus.forEach((s,i)=> binds['rs'+i] = s);
  }

  if (gameType?.length) {
    where += ` AND t.GAME_TYPE IN (${gameType.map((_,i)=>':gt'+i).join(',')})`;
    gameType.forEach((g,i)=> binds['gt'+i] = g);
  }

  return { where, binds };
}

module.exports = { buildWhereClause };
