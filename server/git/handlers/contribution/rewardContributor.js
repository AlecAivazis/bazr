// local imports
import database from '~/server/database'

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
        const prevTxCount = (await database('transactions')
            .where({
                project: projectId,
                issueNumber
            })
            .count())[0]['count(*)']

        // if we haven't seen a transaction for this record yet
        if (prevTxCount === 0) {
            // record a transaction for this contribution
            await database('transactions').insert({
                project: projectId,
                issueNumber,
                created_at: new Date(),
                recipientId: userId,
                amount: 1
            })
        }
    }
}
