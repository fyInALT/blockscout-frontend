// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex, Text } from '@chakra-ui/react';
import React from 'react';

import type { FrameTransaction } from '../types/api';

import AddressEntity from 'src/slices/address/components/entity/AddressEntity';

import { useMultichainContext } from 'src/features/multichain/context';

import * as DetailedInfo from 'src/shared/detailed-info/DetailedInfo';
import { route } from 'src/shared/router/routes';

import { Badge } from 'src/toolkit/chakra/badge';
import { Link } from 'src/toolkit/chakra/link';

import { formatQuantity, FRAME_MODES, FRAME_RESULTS } from '../utils/public-01';

interface Props {
  tx: FrameTransaction | undefined;
}

const STATUS_COLORS = { '0x1': 'green', '0x0': 'red', '0x2': 'gray' } as const;

const FrameDetails = ({ tx }: Props) => {
  const context = useMultichainContext();
  if (!tx) {
    return (
      <>
        <DetailedInfo.ItemLabel>EIP-8141 frames</DetailedInfo.ItemLabel>
        <DetailedInfo.ItemValue>Frame data unavailable</DetailedInfo.ItemValue>
      </>
    );
  }
  const href = route({ pathname: '/block/[height_or_hash]', query: { height_or_hash: tx.blockHash } }, context);
  const entries = Object.groupBy(tx.claims, claim => claim.frameIndex);

  return (
    <>
      <DetailedInfo.ItemLabel hint="Address charged the transaction fee. The budget is the total fee cap.">Fee payer</DetailedInfo.ItemLabel>
      <DetailedInfo.ItemValue multiRow columnGap={ 3 }>
        <AddressEntity address={{ hash: tx.payer }}/>
        <Text color="text.secondary">Budget { formatQuantity(tx.fees.maxFee) } wei</Text>
      </DetailedInfo.ItemValue>
      <DetailedInfo.ItemLabel hint="Ordered execution frames and their individual receipt results.">EIP-8141 frames</DetailedInfo.ItemLabel>
      <DetailedInfo.ItemValue multiRow whiteSpace="normal">
        <Box w="full" minW={ 0 } overflowWrap="anywhere">
          <Flex alignItems="center" flexWrap="wrap" gap={ 2 } mb={ 2 }>
            <Badge colorPalette="blue">Type 6</Badge>
            <Text>Nonce { formatQuantity(tx.nonceSeq) }</Text>
            <Text color="text.secondary">{ tx.inlineProofs } inline proofs</Text>
          </Flex>
          { tx.frames.map((frame, index) => {
            const result = tx.frameResults[index];
            const claims = entries[index] ?? [];
            return (
              <Box key={ index } borderTopWidth="1px" borderColor="border.divider" py={ 2 }>
                <Flex gap={ 2 } alignItems="center" flexWrap="wrap">
                  <Text fontWeight="medium">#{ index } · { FRAME_MODES[frame.mode] }</Text>
                  <Text color="text.secondary">Mode { Number(frame.mode) }</Text>
                  <Badge colorPalette={ STATUS_COLORS[result.status] }>
                    { FRAME_RESULTS[result.status] }
                  </Badge>
                  { frame.target && <AddressEntity address={{ hash: frame.target }}/> }
                </Flex>
                <Text color="text.secondary" textStyle="sm" mt={ 1 }>
                  Execution gas { formatQuantity(result.gasUsed) } · State gas { formatQuantity(result.stateGasUsed) }
                  { frame.value !== '0x0' && ' · ' + formatQuantity(frame.value) + ' wei' }
                </Text>
                { claims.length > 0 && (
                  <details>
                    <summary>{ claims.length } EIP-8288 { claims.length === 1 ? 'claim' : 'claims' }</summary>
                    { claims.map(claim => (
                      <Box key={ claim.entryIndex } textStyle="sm" mt={ 2 }>
                        <Text fontWeight="medium">Claim #{ claim.entryIndex } · leanSPHINCS · 0x81a3</Text>
                        <Text>Public key</Text>
                        <Box fontFamily="mono">0x{ claim.dependency.slice(46, 118) }</Box>
                        <Text>Resolved message</Text>
                        <Box fontFamily="mono">0x{ claim.dependency.slice(118) }</Box>
                      </Box>
                    )) }
                  </details>
                ) }
                { frame.data !== '0x' && (
                  <details>
                    <summary>Raw frame data ({ (frame.data.length - 2) / 2 } bytes)</summary>
                    <Box fontFamily="mono" textStyle="sm" maxH="180px" overflowY="auto">{ frame.data }</Box>
                  </details>
                ) }
              </Box>
            );
          }) }
          { tx.claims.length > 0 && <Link href={ href + '#aggregation' }>View block aggregate proof</Link> }
        </Box>
      </DetailedInfo.ItemValue>
    </>
  );
};

export default FrameDetails;
