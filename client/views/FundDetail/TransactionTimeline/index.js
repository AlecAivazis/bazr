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
    const data = []
    // the current total
    let total = BigNumber(0)

    // for each transactions
    for (const { time, amount } of contract.transactions) {
        // add the amount to the running total
        total = total.add(web3.utils.fromWei(amount.toString(), 'ether'))

        // add an entry to timeline data
        data.push({
            time: moment.unix(time),
            value: total
        })
    }

    // add some test data
    data.unshift(
        {
            value: data[0].value.add('0.05').minus('0.02'),
            time: data[0].time.clone().subtract(4, 'day')
        },
        {
            value: data[0].value.add('0.05'),
            time: data[0].time.clone().subtract(1, 'day')
        }
    )

    // render the timeline
    return (
        <Chart style={style}>
            <Timeseries initialValue={BigNumber('0')} data={data} />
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
                    amount
                    time
                }
                ... on ContractWithdrawl {
                    amount
                    time
                }
            }
        }
    `
)
