// external imports
import { GraphQLScalarType } from 'graphql'
import { makeExecutableSchema } from 'graphql-tools'
import BigNumber from 'bignumber.js'
import { Kind } from 'graphql/language'
import { withFilter, PubSub } from 'graphql-subscriptions'
import moment from 'moment'
// local imports
import { Fund } from '~/contracts'
import { promisify, sleep } from '~/client/schema/utils'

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
        scalar DateTime

        input DepositEtherInput {
            address: String!
            amount: BigNumber!
        }

        type ContractDeposit {
            userAddress: String!
            amount: BigNumber!
            balance: BigNumber!
            time: DateTime!
        }

        type ContractWithdrawl {
            userAddress: String!
            projectName: String!
            amount: BigNumber!
            balance: BigNumber!
            time: DateTime!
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
            balance: fund => window.web3.eth.getBalance(fund.options.address),
            address: fund => fund.options.address,
            transactions: async fund => {
                // grab the number of transactions associated with the fund
                const numberOfTransactions = await fund.methods.numberOfTransactions().call()

                // look up the list of transactions in "parallel"
                var transactions = await Promise.all(
                    [...new Array(numberOfTransactions)].map((_, i) => fund.methods.transaction(i).call())
                )

                // return the array encoded structs as objects with the relevant information
                return transactions.map(({ account, projectName, direction, amount, time, balance }) => ({
                    userAddress: account,
                    projectName,
                    direction: parseInt(direction.toString()),
                    amount,
                    balance,
                    time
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
                // update the fund's address
                const fund = Fund.clone()
                fund.options.address = address
                fund.setProvider(web3.eth.currentProvider)
                // get the contract at the specified address
                return fund
            }
        },
        Mutation: {
            depositEther: async (_, { input: { address: fundAddress, amount } }) => {
                console.log('depositing ether in contract')
                // deposit the ether into the designated fund
                const txHash = await promisify(Fund.at(fundAddress).deposit.sendTransaction, {
                    from: window.web3.eth.accounts[0],
                    value: window.web3.toWei(amount, 'ether')
                })

                // need to wait for transaction to be mined by watching the receipt
                let receipt = null
                while (!receipt) {
                    try {
                        receipt = await promisify(window.web3.eth.getTransactionReceipt, txHash)
                    } catch (err) {
                        await sleep(50)
                    }
                }

                // make sure it was a success
                if (receipt.state === 0) {
                    throw new Error('Ethereum transaction failed for unknown reason.')
                }

                // we're done here
                return true
            }
        },
        Subscription: {
            fundTransaction: {
                resolve: fundTransaction => {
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
        }),
        DateTime: new GraphQLScalarType({
            name: 'DateTime',
            serialize: value => value,
            parseValue: value => moment.unix(value),
            parseLiteral(ast) {
                if (ast.kind === Kind.INT || ast.kind === Kind.STRING) {
                    return parseInt(ast.value)
                }

                return null
            }
        })
    }
})
