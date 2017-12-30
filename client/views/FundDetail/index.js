// external imports
import React from 'react'
import { graphql } from 'react-relay'
import { H1, Flex, PrimaryButton, BooleanState } from 'quark-web'
import PropTypes from 'prop-types'
// local imports
import { QueryRenderer } from '~/client/components'
import { DepositEtherOverlay } from '~/client/overlays'
import { promisify } from '~/client/schema/utils'
import { Fund, FundArtifact } from '~/contracts'

const FundDetail = ({ match: { params: { address } } }, { environment }) => (
    <QueryRenderer
        query={graphql`
            query FundDetailQuery($address: String!) {
                contract: fundContract(address: $address) {
                    address
                    transactions {
                        __typename
                        ... on ContractDeposit {
                            amount
                        }
                    }
                    fund {
                        name
                        ...DepositEtherOverlay_fund
                    }
                }
            }
        `}
        variables={{ address }}
        render={({ contract }) => (
            <BooleanState>
                {({ state, toggle }) => (
                    <React.Fragment>
                        <DepositEtherOverlay visible={state} toggle={toggle} fund={contract.fund} />
                        {console.log(contract.transactions)}
                        <Flex direction="row" justifyContent="space-between">
                            <H1>{contract.fund.name}</H1>
                            <PrimaryButton disabled={!environment} onPress={toggle}>
                                Deposit Ether
                            </PrimaryButton>
                        </Flex>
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
