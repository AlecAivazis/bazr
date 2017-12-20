// external imports
import { makeExecutableSchema } from 'graphql-tools'
// local imports
import { Fund } from '../../contracts'

export default makeExecutableSchema({
    typeDefs: `
        type FundContract {
            balance: Float!
            address: String!
        }

        type Query {
            fundContract(address: String!): FundContract
        }
    `,
    resolvers: {
        FundContract: {
            balance: ({ address }) =>
                new Promise((resolve, reject) =>
                    window.web3.eth.getBalance(address, (err, balance) => {
                        // if something went wrong
                        if (err) {
                            return reject(err)
                        }

                        // we're done compute the balance
                        return resolve(balance)
                    })
                )
        },
        Query: {
            fundContract: (_, { address }) => {
                // get the contract at the specified address
                return {
                    address
                }
            }
        }
    }
})
