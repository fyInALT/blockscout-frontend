// SPDX-License-Identifier: LicenseRef-Blockscout

import { describe, expect, it } from 'vitest';

import capture from '../mocks/17469.json';
import { doraLink, formatQuantity, proofSize, readAggregateBlock, readFrameTransaction } from './public-01';

const chainId = '8288002';
const tx = capture.tx;
const h = capture.block.eth2030;
const proofBlock = (proof: object) => readAggregateBlock({ eth2030: { ...h, proof } }, chainId);
const projection = (patch: object) => readFrameTransaction({ ...tx, eth2030: { ...tx.eth2030, ...patch } }, chainId);

describe('public-01 transaction projection', () => {
  it('retains ordered Mode 5 declarations and resolved signing messages', () => {
    const data = readFrameTransaction(tx, chainId);
    expect(data?.frames.map(frame => frame.mode)).toEqual([ '0x5', '0x1' ]);
    expect(data?.claims[0].dependency.slice(118)).toBe(tx.eth2030.signingHash.slice(2));
    expect(data?.frames[0].data.slice(118)).toBe('0'.repeat(64));
    expect(data?.payer).toBe(tx.eth2030.payer);
    expect(formatQuantity('0xffffffffffffffff')).toBe('18,446,744,073,709,551,615');
  });

  it('keeps inline and duplicate declarations distinct', () => {
    const [ declaration, verify ] = tx.eth2030.frames;
    const claim = tx.eth2030.claims[0];
    const frames = [
      { ...declaration, mode: '0x3', target: '0x' + '0'.repeat(36) + '81a3', data: '0x1234' },
      { ...declaration, data: declaration.data + declaration.data.slice(2) },
      verify,
    ];
    const claims = [ { ...claim, frameIndex: 1 }, { ...claim, frameIndex: 1, entryIndex: 1 } ];
    const data = projection({ frames, inlineProofs: 1, claims, frameResults: Array(3).fill(tx.eth2030.frameResults[0]) });
    expect(data?.claims).toHaveLength(2);
    expect(data?.inlineProofs).toBe(1);
    expect(data?.frames[0].data).toBe('0x1234');
  });

  it('rejects foreign, malformed and mismatched inclusions', () => {
    expect(readFrameTransaction(tx, '1')).toBeUndefined();
    expect(readFrameTransaction({ ...tx, type: 2 }, chainId)).toBeUndefined();
    expect(readFrameTransaction({ ...tx, position: 4 }, chainId)).toBeUndefined();
    expect(projection({ nonceKeys: [ '0x1' ] })).toBeUndefined();
    expect(projection({ frameResults: [] })).toBeUndefined();
    expect(projection({ transactionHash: h.blockDepsHash })).toBeUndefined();
    expect(projection({ blockNumber: '0x1' })).toBeUndefined();
    expect(projection({ signingHash: h.blockDepsHash })).toBeUndefined();
    expect(projection({ claims: [] })).toBeUndefined();
  });
});

describe('public-01 proof projection', () => {
  it('keeps negative savings on the captured public block', () => {
    const data = readAggregateBlock(capture.block, chainId);
    expect(data && proofSize(data)).toEqual({ baseline: 90336, bytes: 167664, delta: -77328 });
    expect(data && doraLink('https://dora.example', data)).toBeUndefined();
    expect(readAggregateBlock(capture.block, '1')).toBeUndefined();
    expect(readAggregateBlock({ eth2030: { ...h, profile: 'legacy' } }, chainId)).toBeUndefined();
    expect(readAggregateBlock({ eth2030: { ...h, uniqueClaims: 17 } }, chainId)).toBeUndefined();
  });

  it.each([ 'pending', 'unavailable', 'mismatch' ])('does not infer proof size for %s', status => {
    const block = proofBlock({ status, proofBytes: 12 });
    expect(block?.proof.status).toBe(status);
    expect(block && proofSize(block)).toBeUndefined();
  });

  it('checks size bounds and links only by the matched current beacon root', () => {
    const beaconRoot = '0x' + '12'.repeat(32);
    const data = proofBlock({ status: 'bytes_matched', proofBytes: 1024, beaconRoot });
    expect(data && doraLink('https://dora.example/base/', data)).toBe('https://dora.example/base/slot/' + beaconRoot + '/pqc');
    expect(data && doraLink('file:///tmp/', data)).toBeUndefined();
    expect(data && proofSize(data)?.delta).toBe(89312);
    expect(proofBlock({ status: 'bytes_matched', proofBytes: 1048577 })).toBeUndefined();
    expect(proofBlock({ status: 'metadata_matched', proofBytes: 0 })).toBeUndefined();
    expect(proofBlock({ status: 'empty' })).toBeUndefined();
  });
});
