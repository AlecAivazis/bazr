// external imports
import { GraphQLScalarType } from 'graphql'
import { makeExecutableSchema } from 'graphql-tools'
import BigNumber from 'bignumber.js'
import { Kind } from 'graphql/language'
import { withFilter, PubSub } from 'graphql-subscriptions'
// local imports
import { Fund } from '~/contracts'
import { promisify } from '~/client/schema/utils'

// track if we are listening to a fund
const watchingFund = {}
const pubsub = new PubSub()

const NEW_CONTRACT_TRANSACTION = 'new_contract_transaction'

// function intervalFunc() {
//     console.log('publishing')
//     pubsub.publish(NEW_CONTRACT_TRANSACTION, {})
// }

// setInterval(intervalFunc, 1500)

export default makeExecutableSchema({
    typeDefs: `
        scalar BigNumber

        input DepositEtherInput {
            address: String!
            amount: BigNumber!
        }

        type ContractDeposit {
            userAddress: String!
            amount: BigNumber!
        }

        type ContractWithdrawl {
            userAddress: String!
            projectName: String!
            amount: BigNumber!
        }

        union ContractTransaction = ContractWithdrawl | ContractDeposit

        type FundContract {
            balance: BigNumber!
            address: String!
            transactions: [ContractTransaction!]!
        }

        type Query {
            fundContract(address: String!): FundContract
        }

        type Mutation {
            depositEther(input: DepositEtherInput!): Boolean!
        }

        type Subscription {
            fundTransaction(address: String!): ContractTransaction
        }
    `,
    resolvers: {
        FundContract: {
            balance: fund => promisify(window.web3.eth.getBalance, fund.address),
            transactions: async fund => {
                console.log(
                    fund.numberOfTransactions(1, (err, data) => {
                        console.log('hello', data.toNumber())
                    })
                )
                // grab the number of transactions associated with the fund
                const numberOfTransactions = (await promisify(fund.numberOfTransactions)).toNumber()

                // look up the list of transactions in "parallel"
                var transactions = await Promise.all(
                    [...new Array(numberOfTransactions)].map(async (_, i) => promisify(fund.transaction, i))
                )

                // return the array encoded structs as objects with the relevant information
                return transactions.map(([userAddress, projectName, direction, amount, time]) => ({
                    userAddress,
                    projectName,
                    direction: parseInt(direction.toString()),
                    amount
                }))
            }
        },
        ContractTransaction: {
            __resolveType: (obj, context, info) => {
                switch (obj.direction) {
                    case 0:
                        return 'ContractDeposit'
                    case 1:
                        return 'ContractWithdrawl'
                }
            }
        },
        Query: {
            fundContract: (_, { address }) => {
                // get the contract at the specified address
                return Fund.at(address)
            }
        },
        Mutation: {
            depositEther: async (_, { input: { address: fundAddress, amount } }) => {
                // deposit the ether into the designated fund
                await promisify(Fund.at(fundAddress).deposit, {
                    from: window.web3.eth.accounts[0],
                    value: window.web3.toWei(amount, 'ether')
                })

                return true
            }
        },
        Subscription: {
            fundTransaction: {
                resolve: fundTransaction => {
                    console.log('encountered new transaction', fundTransaction)
                    return {
                        fundTransaction
                    }
                },
                subscribe: () => pubsub.asyncIterator(NEW_CONTRACT_TRANSACTION)
            }
        },
        BigNumber: new GraphQLScalarType({
            name: 'BigNumber',
            serialize: value => value,
            parseValue: value => {
                return new BigNumber(value)
            },
            parseLiteral(ast) {
                if (ast.kind === Kind.INT || ast.kind === Kind.STRING) {
                    return new BigNumber(ast.value)
                }

                return null
            }
        })
    }
})
