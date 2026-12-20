import crypto from 'crypto';

export function computePayuForwardHash({ key, txnid, amount, productinfo, firstname, email, salt }) {
  const emptyUdfs = new Array(10).fill('');
  return crypto
    .createHash('sha512')
    .update([key, txnid, amount, productinfo, firstname, email, ...emptyUdfs, salt].join('|'))
    .digest('hex');
}

export function verifyPayuReverseHash(body, salt, key) {
  const emptyUdfs = new Array(10).fill('');
  const expected = crypto
    .createHash('sha512')
    .update(
      [salt, body.status, ...emptyUdfs, body.email, body.firstname, body.productinfo, body.amount, body.txnid, key].join(
        '|'
      )
    )
    .digest('hex');
  const received = String(body.hash || '');
  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(received, 'utf8'))
  );
}
