import { PublicKey, SYSVAR_CLOCK_PUBKEY } from '@trezoa/web3.js';
import * as trezoaanchor from '@trezoa-serum/trezoaanchor';
import { simulateTransaction } from '@trezoa-serum/common';

export async function vestingSigner(
  programId: PublicKey,
  vesting: PublicKey,
): Promise<{ publicKey: PublicKey; nonce: number }> {
  const [publicKey, nonce] = await trezoaanchor.web3.PublicKey.findProgramAddress(
    [vesting.toBuffer()],
    programId,
  );
  return {
    publicKey,
    nonce,
  };
}

// Simulates the `availableForWithdrawal` instruction to funnel out a the
// emitted log data (as a hack to get a return value).
export async function availableForWithdrawal(
  lockupClient: trezoaanchor.Program,
  vesting: PublicKey,
): Promise<trezoaanchor.BN> {
  let tx = lockupClient.transaction.availableForWithdrawal({
    accounts: {
      vesting,
      clock: SYSVAR_CLOCK_PUBKEY,
    },
  });
  tx.setSigners(...[lockupClient.provider.wallet.publicKey]);
  let resp = await simulateTransaction(
    lockupClient.provider.connection,
    tx,
    'recent',
  );
  if (resp.value.err) {
    throw new Error(`RPC error: ${resp.value.err.toString()}`);
  }
  let log = resp.value.logs![1].slice('Program log: '.length);
  return new trezoaanchor.BN(JSON.parse(log).result);
}
