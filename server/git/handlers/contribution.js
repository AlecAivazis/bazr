// external imports
import moment from 'moment'
// local imports
import GithubRepo from '../client'
import database from '../../database'

// this function handles the primary logic when a Pull Request event is recieved from
// a project webhook.
export default async ({ pull_request }, { repo }) => {
    // if the PR was closed (not merged)
    if (!pull_request.merged) {
        // don't reward anyone anything
        return
    }

    // find the list of issue numbers in the PR content
    const issues = relatedIssues(pull_request.body)
    // reward the author of the pull request based on the value of the closed issues
    await rewardContributor({
        contributor: pull_request.user.login,
        repo: repo || new GithubRepo(pull_request.repo.owner.login, pull_request.repo.name),
        issues
    })
}

// rewardContributor rewards the contributor according to the value of the designated issues
export const rewardContributor = async ({ contributor, repo, issues: issueIds }) => {
    // QUESTION: do we reward a subset of these issues? Is one issue out of these indication
    //           something funky is going on? If we allow PRs to partially reward, do we store
    //           some reference to the closed issue so we can resole it later?

    // look up row of the contributor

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

    // get the information required from the project
    const [project] = await database('projects')
        .where({ repoID: `${repo._owner}/${repo._repo}` })
        .select('created_at', 'id')

    // if we don't recognize the project
    if (!project) {
        // something is wrong (how did we get the hook?) '
        return
    }

    // check if the user is not already a member of the project
    if (
        (await database('project_membership')
            .where({ userId, projectId: project.id })
            .count())[0]['count(*)'] === 0
    ) {
        // create an entry in the membership table
        await database('project_membership').insert({ userId, projectId: project.id })
    }

    // get the state of each issue as far as github is concerned
    let issues = (await Promise.all(
        issueIds.map(issue =>
            repo.query(`
                issue(number: ${issue}) {
                    state
                    number
                    closedAt
                    comments(first: 1){
                        edges {
                            node {
                                reactions(content:THUMBS_UP) {
                                    totalCount
                                }
                            }
                        }
                    }
                }
            `)
        )
    )).map(({ issue }) => issue)

    // we only care about issues that are closed after the project was created
    issues = issues.filter(issue => moment(issue.closedAt).isAfter(project.created_at))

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
export const magicWords = ['fixed', 'fixes']
// the regex to find a related issue
const regexSource = `(${magicWords.join('|')}) #(\\d+)`
const globalRegex = new RegExp(regexSource, 'g')
const regex = new RegExp(regexSource)

export const relatedIssues = body =>
    // return the number in each match (group 2)
    body.match(globalRegex).map(match => parseInt(regex.exec(match)[2]))
