// external imports
import moment from 'moment'
// local imports
import GithubRepo from '~/server/git/client'
import database from '~/server/database'

// this function handles the primary logic when a Pull Request event is recieved from
// a project webhook.
export default async ({ pull_request }, { repo }) => {
    // if the PR was closed (not merged)
    if (!pull_request.merged) {
        // don't reward anyone anything
        return
    }

    // look up row of the contributor
    const contributor = pull_request.user.login

    // look for the list of users with that name
    const existingUsers = await database('users').where({ accountName: contributor })
    // the id of the target user
    let userId

    // TODO: wrap all of these inserts in a transaction

    // check if this is the first time we've encountered this user
    if (existingUsers.length === 0) {
        // if so, we need to create a user record
        userId = (await database('users').insert({ accountName: contributor }))[0]
        // we know this user
    } else {
        // use the correct id
        userId = existingUsers[0].id
    }

    // make sure we only reward non-malicious issues designated by the pull request
    const [issues, project] = await _filterIssues({
        contributor: userId,
        repo: repo || new GithubRepo(pull_request.repo.owner.login, pull_request.repo.name),
        issues: _issuesInPR(pull_request.body)
    })

    // reward the contributor for the issues we approve
    await _rewardContributor({
        project,
        issues,
        userId
    })
}

export const _rewardContributor = async ({ project, issues, userId }) => {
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
        const prevTxCount = (await database('transactions')
            .where({
                project: project.id,
                issueNumber: issue.number
            })
            .count())[0]['count(*)']

        // if we haven't seen a transaction for this record yet
        if (prevTxCount === 0) {
            // record a transaction for this contribution
            await database('transactions').insert({
                project: project.id,
                issueNumber: issue.number,
                created_at: new Date(),
                recipientId: userId,
                amount: 1
            })
        }
    }
}

// the list of magic words according to
export const _magicWords = ['fixed', 'fixes']
// the regex to find a related issue
const regexSource = `(${_magicWords.join('|')}) #(\\d+)`
const globalRegex = new RegExp(regexSource, 'g')
const regex = new RegExp(regexSource)

export const _issuesInPR = body =>
    // return the number in each match (group 2)
    body.match(globalRegex).map(match => parseInt(regex.exec(match)[2]))
