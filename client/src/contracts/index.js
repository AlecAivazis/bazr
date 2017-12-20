// local imports
import FundArtifact from './Fund.json' 
import browserEnv from 'browser-env'

export const Fund = window.web3 ? window.web3.eth.contract(FundArtifact.abi) : null
