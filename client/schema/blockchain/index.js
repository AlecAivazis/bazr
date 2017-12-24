// external imports
import { GraphQLScalarType } from 'graphql'
import { makeExecutableSchema } from 'graphql-tools'
import BigNumber from 'bignumber.js'
import { Kind } from 'graphql/language'
// local imports
import { Fund } from '~/contracts'
import { promisify } from '~/client/schema/utils'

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
    `,
    resolvers: {
        FundContract: {
            balance: fund => promisify(window.web3.eth.getBalance, fund.address),
            transactions: async fund => {
                // grab the number of transactions associated with the fund
                const numberOfTransactions = await promisify(fund.numberOfTransactions)

                // look up the list of transactions in "parallel"
                var transactions = await Promise.all(
                    [...new Array(numberOfTransactions)].map(async (_, i) => promisify(fund.transaction, i))
                )

                // return the array encoded structs as objects of the relevant information
                return transactions.map(([account, projectName, direction, amount, time]) => ({
                    userAddress: account,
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
            depositEther: (_, { input: { address: fundAddress, amount } }) =>
                new Promise((resolve, reject) => {
                    // the acount of the user
                    const userAddress = window.web3.eth.accounts[0]
                    // the amount we are sending in wei
                    const transactionAmount = window.web3.toWei(amount, 'ether')

                    // deposit the ether into the designated fund
                    window.web3.eth.sendTransaction(
                        {
                            from: userAddress,
                            to: fundAddress,
                            value: transactionAmount
                        },
                        (err, data) => {
                            if (err) {
                                reject(err)
                            } else {
                                resolve(true)
                            }
                        }
                    )
                })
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
