// external imports
import * as React from 'react'
import { createFragmentContainer, graphql } from 'react-relay'
import { Flex, Text } from 'quark-web'

const FundedProjects = ({ contract }) => (
    <Flex>
        <Text>funded projects</Text>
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
