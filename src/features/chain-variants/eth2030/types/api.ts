// SPDX-License-Identifier: LicenseRef-Blockscout

import * as v from 'valibot';

const hash = v.pipe(v.string(), v.regex(/^0x[\da-f]{64}$/i));
const address = v.pipe(v.string(), v.regex(/^0x[\da-f]{40}$/i));
const quantity = v.pipe(v.string(), v.regex(/^0x(?:0|[1-9a-f][\da-f]{0,63})$/i));
const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0));

export const transactionSchema = v.object({
  chainId: v.literal('0x7e7702'),
  transactionHash: hash,
  transactionIndex: quantity,
  blockHash: hash,
  blockNumber: quantity,
  sender: address,
  payer: address,
  nonceKeys: v.pipe(v.array(v.unknown()), v.length(0)),
  nonceSeq: v.pipe(quantity, v.maxLength(18)),
  signingHash: hash,
  fees: v.object({ maxFee: quantity }),
  inlineProofs: count,
  frames: v.pipe(v.array(v.object({
    mode: v.picklist([ '0x0', '0x1', '0x2', '0x3', '0x5' ]),
    target: v.nullable(address),
    value: quantity,
    data: v.pipe(v.string(), v.regex(/^0x([\da-f]{2})*$/i)),
  })), v.minLength(1), v.maxLength(64)),
  frameResults: v.array(v.object({
    status: v.picklist([ '0x0', '0x1', '0x2' ]),
    gasUsed: quantity,
    stateGasUsed: quantity,
  })),
  claims: v.array(v.object({
    frameIndex: count,
    entryIndex: count,
    dependency: v.pipe(v.string(), v.regex(/^0x0{36}81a32420[\da-f]{136}$/i)),
  })),
});

export const blockSchema = v.object({
  profile: v.literal('eth2030-8288-p0-v6'),
  slotNumber: quantity,
  blockDepsHash: hash,
  dependencyProofHash: hash,
  declarations: count,
  uniqueClaims: count,
  inlineProofs: count,
  proof: v.variant('status', [
    v.object({ status: v.literal('empty') }),
    v.object({ status: v.literal('pending') }),
    v.object({ status: v.literal('unavailable') }),
    v.object({ status: v.literal('mismatch') }),
    v.object({ status: v.literal('metadata_matched'), proofBytes: v.pipe(count, v.minValue(1), v.maxValue(1048576)) }),
    v.object({
      status: v.literal('bytes_matched'),
      proofBytes: v.pipe(count, v.minValue(1), v.maxValue(1048576)),
      beaconRoot: v.nullish(hash),
    }),
  ]),
});

export type FrameTransaction = v.InferOutput<typeof transactionSchema>;
export type AggregateBlock = v.InferOutput<typeof blockSchema>;
