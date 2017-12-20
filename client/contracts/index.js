// local imports
import FundArtifact from './Fund.json'

export const Fund = window.web3 ? window.web3.eth.contract(FundArtifact.abi) : null
