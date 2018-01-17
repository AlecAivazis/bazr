// local imports
import database from '~/server/database'
import findProjectFunds from './findProjectFunds'
import amountForContribution from './amountForContribution'
import profileForProject from './profileForProject'

export default async ({ projectId, issues, userId }) => {
    // check if the user is not already a member of the project
    if (
        (await database('project_membership')
            .where({ userId, projectId })
            .count())[0]['count(*)'] === 0
    ) {
        // create an entry in the membership table
        await database('project_membership').insert({ userId, projectId })
    }

    // for each issue we care about
    for (const issueNumber of issues) {
        // look for a transaction record for this issue
        const txBatchCount = (await database('transactions')
            .where({
                project: projectId,
                issueNumber
            })
            .distinct('batchNumber')).length
        // if we haven't seen a transaction for this record yet
        if (txBatchCount === 0) {
            // compute the amount this contribution is worth
            const contributionAmount = amountForContribution()

            // compute the project profile for the designated project
            const profile = await profileForProject(projectId)

            // TODO: turn this into a batch insert
            // for each piece of funding we could find
            for (const { fundId, amount } of await findProjectFunds(profile, contributionAmount)) {
                // record a transaction for this contribution
                await database('transactions').insert({
                    project: projectId,
                    issueNumber,
                    created_at: new Date(),
                    recipientId: userId,
                    amount,
                    fund: fundId,
                    batchNumber: 0
                })
            }
        }
    }
}
