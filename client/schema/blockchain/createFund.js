// external imports
import { offsetToCursor } from 'graphql-relay'
// local improts
import { Fund } from '~/contracts'
import { queryServer } from '~/client/schema/utils'

const deployFund = (name, deposit = 0) =>
    new Promise((resolve, reject) => {
        // deploy a fund using the clients eth integration
        Fund.new(
            process.env.SERVER_BLOCKCHAIN_ADDRESS,
            {
                from: window.web3.eth.accounts[0],
                value: deposit
            },
            (err, fund) => {
                // make sure nothing went wrong
                if (err || !fund) {
                    return reject(err)
                }

                // grab the needed fund information
                let { address, transactionHash } = fund

                // when the contract doesn't have an address (normalizes: https://github.com/MetaMask/metamask-extension/issues/2426)
                if (!address) {
                    // wait for the transaction receipt
                    window.web3.eth.getTransactionReceipt(transactionHash, (err, { contractAddress: address }) => {
                        // make sure nothing went wrong
                        if (err) {
                            return reject(err)
                        }

                        // we're done here
                        return resolve(address)
                    })
                }
            }
        )
    })

export default async (_, { input: { name, deposit } }) => {
    // create the fund contract
    const address = await deployFund(name, deposit)

    // create the corresponding fund on the server
    const { CreateFund: { fund: { id } } } = await queryServer(`
        mutation {
            CreateFund(input: { name: "${name}", address: "${address}"}) {
                fund {
                    id
                }
            }
        }
    `)

    // return the fund we just made
    return {
        cursor: offsetToCursor(id),
        node: {
            name,
            address,
            id
        }
    }
}
