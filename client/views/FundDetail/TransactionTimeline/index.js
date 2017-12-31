// external imports
import * as React from 'react'
import { createFragmentContainer, graphql } from 'react-relay'
import { Flex, Text } from 'quark-web'
import moment from 'moment'
import BigNumber from 'bignumber.js'
// local imports
import { Timeseries } from '~/client/components'

const TransactionTimeline = ({ contract }) => {
    // the timeline shows an aggregation of amount per unit time
    const timelineData = []
    // the current total
    let total = BigNumber(0)

    // for each transactions
    for (const { time, amount } of contract.transactions) {
        // add the amount to the running total
        total = total.add(amount)
        // add an entry to timeline data
        timelineData.push({
            time: moment.unix(time),
            value: BigNumber(web3.utils.fromWei(total.toString(), 'ether'))
        })
    }

    timelineData.push(
        {
            value: timelineData[0].value.add('0.05'),
            time: timelineData[0].time.clone().add(1, 'day')
        },
        {
            value: timelineData[0].value.add('0.06'),
            time: timelineData[0].time.clone().add(4, 'day')
        }
    )

    console.log(timelineData)

    return <Timeseries data={timelineData} style={{ height: 200 }} />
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
