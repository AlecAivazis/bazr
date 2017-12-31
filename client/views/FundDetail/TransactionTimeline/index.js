// external imports
import * as React from 'react'
import { createFragmentContainer, graphql } from 'react-relay'
import { Flex, Text } from 'quark-web'
import moment from 'moment'
import BigNumber from 'bignumber.js'
// local imports
import { Timeseries, Chart, WeekAxis } from '~/client/components'

const TransactionTimeline = ({ contract, style }) => {
    // the timeline shows an aggregation of amount per unit time
    const data = contract.transactions.map(({ time, balance, ...rest }) => ({
        ...rest,
        time: moment.unix(time),
        value: BigNumber(web3.utils.fromWei(balance, 'ether'))
    }))

    // compute the initial value
    const initialValue = do {
        const amount = web3.utils.fromWei(data[0].amount, 'ether')
        // if the first transaction was a deposit
        if (data[0].__typename === 'ContractDeposit') {
            // the balance before the transaction is less than its current value
            data[0].value.minus(amount)
            // the transaction was a withdrawl
        } else {
            // the balance before the transaction is great than its current value
            data[0].value.plus(amount)
        }
    }

    // render the timeline
    return (
        <Chart style={style}>
            <Timeseries initialValue={initialValue} data={data} />
            <WeekAxis />
        </Chart>
    )
}

export default createFragmentContainer(
    TransactionTimeline,
    graphql`
        fragment TransactionTimeline_contract on FundContract {
            transactions {
                __typename
                ... on ContractDeposit {
                    balance
                    time
                    amount
                }
                ... on ContractWithdrawl {
                    balance
                    time
                    amount
                }
            }
        }
    `
)
