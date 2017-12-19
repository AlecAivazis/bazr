// grab the fund contract
import { Fund } from '../../contracts'

export default async (_, { input: { name } }) => {

    // ocoo
    console.log(Fund)

    return {
        id: 1,
        name,
        address: '1234'
    }
}
