// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex, Text } from '@chakra-ui/react';
import React from 'react';

import type { AggregateBlock } from '../types/api';

import buildUrl from 'src/api/utils/build-url';

import { useChainConfig } from 'src/slices/chain/useChainConfig';

import { useMultichainContext } from 'src/features/multichain/context';

import * as DetailedInfo from 'src/shared/detailed-info/DetailedInfo';

import { Badge } from 'src/toolkit/chakra/badge';
import { Link } from 'src/toolkit/chakra/link';

import { doraLink, formatQuantity, proofSize, PROOF_STATES } from '../utils/public-01';

interface Props {
  block: AggregateBlock;
  hash: string;
  canonical: boolean;
}

const AggregateDetails = ({ block, hash, canonical }: Props) => {
  const context = useMultichainContext();
  const beacon = useChainConfig().features.beaconChain;
  const size = proofSize(block);
  const state = block.proof.status;
  const download = canonical && state === 'bytes_matched' && /^0x[\da-f]{64}$/i.test(hash) ?
    buildUrl('core:eth2030_proof', { hash }, undefined, false, context?.chain) : undefined;
  const dora = download && beacon.isEnabled ? doraLink(beacon.eth2030DoraUrl, block) : undefined;

  return (
    <>
      <DetailedInfo.ItemLabel id="aggregation" hint="Mode 5 claims are resolved and deduplicated across the block. Mode 3 proofs stay inline.">
        EIP-8288 aggregation
      </DetailedInfo.ItemLabel>
      <DetailedInfo.ItemValue multiRow whiteSpace="normal">
        <Box w="full" minW={ 0 } overflowWrap="anywhere">
          <Flex flexWrap="wrap" gap={ 2 } alignItems="center">
            <Badge colorPalette={ state === 'mismatch' ? 'red' : 'blue' }>{ PROOF_STATES[state] }</Badge>
            <Text color="text.secondary">RC3 · v6 · Slot { formatQuantity(block.slotNumber) }</Text>
          </Flex>
          <Flex gap={ 4 } flexWrap="wrap" mt={ 2 }>
            <Text>{ block.declarations } declarations</Text>
            <Text>{ block.uniqueClaims } unique claims</Text>
            <Text>{ block.inlineProofs } inline proofs</Text>
          </Flex>
          { size && (
            <Box mt={ 2 }>
              <Text fontWeight="medium">
                { size.bytes.toLocaleString('en-US') } B proof
                { ' · ' }
                { size.delta === 0 ? 'Break-even' : Math.abs(size.delta).toLocaleString('en-US') + (size.delta < 0 ? ' B larger' : ' B saved') }
              </Text>
              <Text color="text.secondary" textStyle="sm">
                Compared with { size.baseline.toLocaleString('en-US') } B of standalone signatures at 5,646 B per unique claim.
              </Text>
              { state === 'metadata_matched' && <Text textStyle="sm">Size reported by the execution client. Proof bytes have not been checked.</Text> }
              { state === 'bytes_matched' && <Text textStyle="sm">Bytes match the proof commitment. No independent proof verification.</Text> }
            </Box>
          ) }
          <Box mt={ 2 } textStyle="sm">
            <Text color="text.secondary">Dependency set hash</Text>
            <Box fontFamily="mono">{ block.blockDepsHash }</Box>
            <Text color="text.secondary" mt={ 1 }>Proof hash</Text>
            <Box fontFamily="mono">{ block.dependencyProofHash }</Box>
          </Box>
          { download && (
            <Flex mt={ 2 } gap={ 4 } flexWrap="wrap">
              <Link href={ download } prefetch={ false } download={ hash + '.proof' }>Download proof</Link>
              { dora && <Link href={ dora } external>View in Dora</Link> }
            </Flex>
          ) }
        </Box>
      </DetailedInfo.ItemValue>
    </>
  );
};

export default AggregateDetails;
