// SPDX-License-Identifier: LicenseRef-Blockscout

import * as v from 'valibot';

import type { AggregateBlock, FrameTransaction } from '../types/api';
import { blockSchema, transactionSchema } from '../types/api';
import type { schemas } from '@blockscout/api-types';

export const FRAME_MODES = {
  '0x0': 'Default',
  '0x1': 'Verify',
  '0x2': 'Sender',
  '0x3': 'Inline proof',
  '0x5': 'Dependency declaration',
};

export const FRAME_RESULTS = { '0x0': 'Failed', '0x1': 'Success', '0x2': 'Skipped' };

export const PROOF_STATES = {
  empty: 'No aggregate claims',
  pending: 'Awaiting proof data',
  unavailable: 'Proof unavailable',
  mismatch: 'Commitment mismatch',
  metadata_matched: 'Metadata matched',
  bytes_matched: 'Proof bytes matched',
};

export function formatQuantity(value: string) {
  return BigInt(value).toLocaleString('en-US');
}

function claimsMatch(tx: FrameTransaction) {
  let offset = 0;
  for (const [ index, frame ] of tx.frames.entries()) {
    if (frame.mode !== '0x5') {
      continue;
    }
    const count = (frame.data.length - 2) / 180;
    if (!Number.isInteger(count) || count < 1 || count > 256) {
      return false;
    }
    for (let entry = 0; entry < count; entry++) {
      const claim = tx.claims[offset++];
      const raw = frame.data.slice(2 + entry * 180, 182 + entry * 180);
      const message = raw.slice(116);
      const resolved = /^0{64}$/.test(message) ? tx.signingHash.slice(2) : message;
      if (claim?.frameIndex !== index || claim.entryIndex !== entry ||
          claim.dependency.toLowerCase() !== '0x' + raw.slice(0, 116).toLowerCase() + resolved.toLowerCase()) {
        return false;
      }
    }
  }
  return offset === tx.claims.length;
}

type Tx = Pick<schemas['TransactionResponse'], 'hash' | 'position' | 'type' | 'block_number'> & {
  from: Pick<schemas['TransactionResponse']['from'], 'hash'>;
  eth2030?: unknown;
};

export function readFrameTransaction(data: Tx, chainId?: string) {
  if (chainId !== '8288002' || data.type !== 6 || !('eth2030' in data)) {
    return;
  }
  const result = v.safeParse(transactionSchema, data.eth2030);
  if (!result.success) {
    return;
  }
  const tx = result.output;
  if (tx.transactionHash.toLowerCase() !== data.hash.toLowerCase() || tx.sender.toLowerCase() !== data.from.hash.toLowerCase() ||
      Number(tx.transactionIndex) !== data.position || Number(tx.blockNumber) !== data.block_number ||
      tx.frames.length !== tx.frameResults.length || tx.inlineProofs !== tx.frames.filter(frame => frame.mode === '0x3').length ||
      !claimsMatch(tx)) {
    return;
  }
  return tx;
}

export function readAggregateBlock(data: object, chainId?: string) {
  if (chainId !== '8288002' || !('eth2030' in data)) {
    return;
  }
  const result = v.safeParse(blockSchema, data.eth2030);
  if (!result.success) {
    return;
  }
  const block = result.output;
  if (block.uniqueClaims > block.declarations || (block.uniqueClaims === 0) !== (block.declarations === 0) ||
      (block.uniqueClaims === 0) !== (block.proof.status === 'empty')) {
    return;
  }
  return block;
}

export function proofSize(block: AggregateBlock) {
  if (!('proofBytes' in block.proof)) {
    return;
  }
  const baseline = block.uniqueClaims * 5646;
  const bytes = block.proof.proofBytes;
  const delta = baseline - bytes;
  return { bytes, baseline, delta };
}

export function doraLink(base: string | undefined, block: AggregateBlock) {
  const proof = block.proof;
  if (!base || proof.status !== 'bytes_matched' || !proof.beaconRoot || !URL.canParse(base)) {
    return;
  }
  const url = new URL(base);
  if (![ 'https:', 'http:' ].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    return;
  }
  return base.replace(/\/+$/, '') + '/slot/' + proof.beaconRoot + '/pqc';
}
