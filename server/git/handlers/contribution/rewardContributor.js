// local imports
import database from '~/server/database'
import findProjectFunds from './findProjectFunds'
import amountForContribution from './amountForContribution'

export default async ({ project, issues, userId, repo }) => {
    // check if the user is not already a member of the project
    if (
        (await database('project_membership')
            .where({ userId, projectId: project.id })
            .count())[0]['count(*)'] === 0
    ) {
        // create an entry in the membership table
        await database('project_membership').insert({ userId, projectId: project.id })
    }

    // for each issue we care about
    for (const issue of issues) {
        // look for a transaction record for this issue
        const txBatchCount = (await database('transactions')
            .where({
                project: project.id,
                issueNumber: issue.number
            })
            .distinct('batchNumber')).length
        // if we haven't seen a transaction for this record yet
        if (txBatchCount === 0) {
            // compute the amount this contribution is worth
            const contributionAmount = amountForContribution(issue)

            // TODO: turn this into a batch insert
            // for each piece of funding we could find
            for (const { fundId, amount } of await findProjectFunds(repo, contributionAmount)) {
                // record a transaction for this contribution
                await database('transactions').insert({
                    project: project.id,
                    issueNumber: issue.number,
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
