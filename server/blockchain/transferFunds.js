// external imports
import Web3 from 'web3'
import tx from 'ethereumjs-tx'
// local imports
import { Fund } from '~/contracts'

// transfer ether from funds to a user
export default async ({ from, to, amount }, { contract, client }) => {
    // the url for the provider
    const providerUrl = `https://${process.env.ETHEREUM_NETWORK}.infura.io/${process.env.INFURA_ACCESS_TOKEN}`
    // point the transfer to the infura provider
    const provider = new Web3.providers.HttpProvider(providerUrl)

    // create an instance of the fund
    const fund = (contract || Fund).clone()
    fund.setProvider(provider)

    // build a web3 instance while we're at it
    const web3 = client || new Web3(provider)

    // direct the fund at the from address
    fund.options.address = from
}
