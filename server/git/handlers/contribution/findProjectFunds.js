// @flow
// local imports
import database from '~/server/database'

export type Funding = {
    fundId: string,
    amount: number
}

export type ProjectCriteriaProfile = {
    minStars?: number,
    maxStars?: number,
    language: string
}

export default async (project: ProjectCriteriaProfile, amount: number): Funding[] => {
    // for now just grab all of the available funds
    const funds = await database('funds').select('id')
    // split up the total amount to deposit from each fund
    return funds.map(fund => ({
        fundId: fund.id,
        amount: amount / funds.length
    }))
}
