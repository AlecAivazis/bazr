// external imports
import url from 'url'
import web3 from 'web3'
import BigNumber from 'bn.js'
// local imports
import { transferFunds } from '.'

test('points the fund at the from address', async () => {
    // create an instance of a mock fund we can spy on
    const contract = new MockContract()
    const client = new MockWeb3()

    // transfer the funds
    await transferFunds({ from: '1234', to: '4567', amount: 1 }, { contract, client })

    // make sure we cloned the contract
    expect(contract._calls.clone).toBeTruthy()

    // make sure we used the right address
    expect(contract.options.address).toEqual('1234')
})

test('uses the infura provider', async () => {
    // create an instance of a mock fund we can spy on
    const contract = new MockContract()
    const client = new MockWeb3()

    // transfer the funds
    await transferFunds({ from: '1234', to: '4567', amount: 1 }, { contract, client })

    // make sure the contract is pointed to infura
    expect(
        url
            .parse(contract._provider.host)
            .hostname.split('.')
            .slice(1)
    ).toEqual(['infura', 'io'])
})

test('signs a transaction offline which invokes the transferReward method', async () => {
    // create an instance of a mock fund we can spy on
    const contract = new MockContract()
    const client = new MockWeb3()

    // transfer the funds
    await transferFunds({ from: '1234', to: '4567', amount: 0.01 }, { contract, client })

    const signature = web3.utils.sha3('transferReward(address,string,uint)').slice(0, 10)
    const argString = ['4567', 'asdf', web3.utils.toWei('0.01', 'ether')]
        .map(arg => web3.utils.toHex(arg).slice(2))
        .join(',')
    console.log(`${signature},${argString}`)

    // make sure we sent a raw transaction
    expect(client._calls.sendRawTransaction).toBeTruthy()

    // compute the data hash for this transaction

    // the function to call has the signature transferReward(address,string,uint)

    expect(client._calls.sendRawTransaction[0]).toEqual({
        nonce: 1,
        to: '4567'
    })

    expect(client._calls.sendRawTransaction[0].gasPrice).toBeGreaterThan(0)
    expect(client._calls.sendRawTransaction[0].gasLimit).toBeGreaterThan(0)
})

test('returns the transaction hash')

// a class that mocks a contract client
class MockContract {
    _calls = {}
    options = {}

    clone = () => {
        // register that we called the clone
        this._calls.clone = []
        return this
    }

    setProvider(provider) {
        this._calls.setProvider = [provider]
        this._provider = provider
    }
}

class MockWeb3 {
    _calls = {}

    toHex = i => {
        this._calls.toHex = [1]
        return web3.utils.toHex(i)
    }

    eth = {
        getTransactionCount: address => {
            this._calls.getTransactionCount = [1]
            return 1
        },
        sendRawTransaction: tx => (this._calls.sendRawTransaction = tx)
    }
}
