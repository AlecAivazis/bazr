// external imports
import React from 'react'
import { graphql } from 'react-relay'
import { H1, Flex, FlexRow, PrimaryButton, BooleanState, Text } from 'quark-web'
import PropTypes from 'prop-types'
import web3 from 'web3'
// local imports
import { QueryRenderer } from '~/client/components'
import { DepositEtherOverlay } from '~/client/overlays'
import { promisify } from '~/client/schema/utils'
import Timeline from './TransactionTimeline'
import FundedProjects from './ContractFundedProjects'
import styles from './styles'

const FundDetail = ({ match: { params: { address } } }, { environment }) => (
    <QueryRenderer
        query={graphql`
            query FundDetailQuery($address: String!) {
                contract: fundContract(address: $address) {
                    balance
                    fund {
                        name
                        ...DepositEtherOverlay_fund
                    }
                    ...TransactionTimeline_contract
                    ...ContractFundedProjects_contract
                }
            }
        `}
        variables={{ address }}
        render={({ contract }) => (
            <BooleanState>
                {({ state, toggle }) => (
                    <React.Fragment>
                        <DepositEtherOverlay visible={state} toggle={toggle} fund={contract.fund} />
                        <Flex direction="row" justifyContent="space-between">
                            <H1>{contract.fund.name}</H1>
                            <PrimaryButton disabled={!environment} onPress={toggle}>
                                Deposit Ether
                            </PrimaryButton>
                        </Flex>
                        <FlexRow justifyContent="flex-start" style={styles.info}>
                            <Text style={styles.infoText}>
                                Current Balance: {web3.utils.fromWei(contract.balance, 'ether')} ether
                            </Text>
                        </FlexRow>
                        <Timeline contract={contract} style={{ marginBottom: 40 }} />
                        <FundedProjects contract={contract} />
                    </React.Fragment>
                )}
            </BooleanState>
        )}
    />
)

FundDetail.contextTypes = {
    environment: PropTypes.any
}

export default FundDetail
