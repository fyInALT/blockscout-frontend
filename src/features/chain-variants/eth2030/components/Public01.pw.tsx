// SPDX-License-Identifier: LicenseRef-Blockscout

import { noop } from 'es-toolkit';
import React from 'react';

import type { schemas } from '@blockscout/api-types';

import type { BlockQuery } from 'src/slices/block/hooks/useBlockQuery';
import BlockDetails from 'src/slices/block/pages/details/BlockDetails';
import TxDetails from 'src/slices/tx/pages/details/info/TxDetails';
import TxsTable from 'src/slices/tx/pages/index/list/TxsTable';

import { test, expect } from 'playwright/lib';

import capture from '../mocks/17469.json';

test('public-01 frame inclusion +@mobile +@dark-mode', async({ render, page, mockEnvs }) => {
  await mockEnvs([ [ 'NEXT_PUBLIC_NETWORK_ID', '8288002' ] ]);
  const data = capture.tx as unknown as schemas['TransactionResponse'];
  await render(<TxDetails data={ data } isLoading={ false } noTxActions/>);
  await expect(page.getByText('[ Contract creation ]')).toHaveCount(0);
  await expect(page.getByText('Fee payer', { exact: true })).toBeVisible();
  await expect(page.getByText('#0 · Dependency declaration')).toBeVisible();
  await expect(page.getByText('#1 · Verify')).toBeVisible();
  await page.getByText('1 EIP-8288 claim').click();
  await expect(page.getByText(capture.tx.eth2030.signingHash, { exact: true })).toBeVisible();
  await expect(page.getByText('View block aggregate proof')).toHaveAttribute('href', '/block/' + capture.block.hash + '#aggregation');
});

test('public-01 block metadata +@mobile +@dark-mode', async({ render, page, mockEnvs }) => {
  await mockEnvs([ [ 'NEXT_PUBLIC_NETWORK_ID', '8288002' ] ]);
  const query = { data: capture.block, isPending: false } as unknown as BlockQuery;
  await render(<BlockDetails query={ query }/>);
  await expect(page.getByText('Metadata matched')).toBeVisible();
  await expect(page.getByText('167,664 B proof · 77,328 B larger')).toBeVisible();
  await expect(page.getByText('Download proof')).toHaveCount(0);
});

test('only matched canonical bytes offer a proof download and Dora link', async({ render, page, mockEnvs }) => {
  await mockEnvs([
    [ 'NEXT_PUBLIC_NETWORK_ID', '8288002' ],
    [ 'NEXT_PUBLIC_HAS_BEACON_CHAIN', 'true' ],
    [ 'NEXT_PUBLIC_ETH2030_DORA_URL', 'https://dora.example' ],
  ]);
  const beaconRoot = '0x' + 'ab'.repeat(32);
  const eth2030 = { ...capture.block.eth2030, proof: { status: 'bytes_matched', beaconRoot, proofBytes: 1000 } };
  const query = { data: { ...capture.block, eth2030 }, isPending: false } as unknown as BlockQuery;
  await render(<BlockDetails query={ query }/>);
  await expect(page.getByText('Download proof')).toHaveAttribute('href', new RegExp('/blocks/' + capture.block.hash + '/eth2030/proof$'));
  await expect(page.getByText('View in Dora')).toHaveAttribute('href', 'https://dora.example/slot/' + beaconRoot + '/pqc');
});

test('a displaced block does not offer downloads', async({ render, page, mockEnvs }) => {
  await mockEnvs([ [ 'NEXT_PUBLIC_NETWORK_ID', '8288002' ] ]);
  const eth2030 = { ...capture.block.eth2030, proof: { status: 'bytes_matched', proofBytes: 1000 } };
  const query = { data: { ...capture.block, eth2030, type: 'reorg' }, isPending: false } as unknown as BlockQuery;
  await render(<BlockDetails query={ query }/>);
  await expect(page.getByText('Proof bytes matched')).toBeVisible();
  await expect(page.getByText('Download proof')).toHaveCount(0);
  await expect(page.getByText('View in Dora')).toHaveCount(0);
});

test('frame list entry keeps its transaction type', async({ render, page, mockEnvs }) => {
  await mockEnvs([ [ 'NEXT_PUBLIC_NETWORK_ID', '8288002' ] ]);
  const tx = capture.tx as unknown as schemas['Transaction'];
  await render(<TxsTable txs={ [ tx ] } sort="default" top={ 0 } onSortToggle={ noop } showBlockInfo/>);
  await expect(page.getByText('Frame transaction')).toBeVisible();
  await expect(page.getByText('Contract creation')).toHaveCount(0);
});
