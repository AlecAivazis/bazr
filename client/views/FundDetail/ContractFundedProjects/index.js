// external imports
import * as React from 'react'
import { createFragmentContainer, graphql } from 'react-relay'
import { Flex, H2 } from 'quark-web'

const FundedProjects = ({ contract }) => (
    <Flex>
        <H2>Funded Projects</H2>
    </Flex>
)

export default createFragmentContainer(
    FundedProjects,
    graphql`
        fragment ContractFundedProjects_contract on FundContract {
            balance
        }
    `
)
