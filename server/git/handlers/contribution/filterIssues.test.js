// external imports
import moment from 'moment'
// local imports
import database, { migrateDb, cleanDb } from '~/server/database'
import GithubRepo from '~/server/git/client'
import filterIssues from './filterIssues'

// make sure we have a valid database to test against
beforeEach(migrateDb)
afterEach(cleanDb)

test('filters out closed issues', async () => {
    // create a filler project
    const [projectId] = await database('projects').insert({ repoId: 'test/repo', created_at: new Date() })
    // create a repo client we can spy on
    const repo = new GithubRepo('test', 'repo')

    // mock the remote data
    repo.mockQuery({
        query: `
                  issue(number: 1) {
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
              `,
        value: {
            issue: {
                state: 'CLOSED',
                number: 1,
                closedAt: moment()
                    .subtract(1, 'day')
                    .unix(),
                comments: {
                    edges: []
                }
            }
        }

        // make sure we got no issues back
    })
    expect(
        await filterIssues({
            repo,
            issues: [1]
        })
    ).toEqual([[], projectId])

    // make sure we queried the api
    expect(repo._queries).toHaveLength(1)
})

test('filters out issues older than the project', async () => {
    const [recipientId] = await database('users').insert({ accountName: 'asdf' })
    const [projectId] = await database('projects').insert({ repoId: 'test/repo', created_at: new Date() })

    // a repo to spy on
    const repo = new GithubRepo('test', 'repo')
    // mock the remote data
    repo.mockQuery({
        query: `
                issue(number: 1) {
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
            `,
        value: {
            issue: {
                state: 'OPEN',
                number: 1,
                closedAt: moment()
                    .subtract(1, 'day')
                    .unix(),
                comments: {
                    edges: [
                        {
                            node: {
                                reactions: {
                                    totalCount: 1
                                }
                            }
                        }
                    ]
                }
            }
        }

        // make sure we got no issues back
    })
    expect(
        await filterIssues({
            repo,
            issues: [1]
        })
    ).toEqual([[], projectId])

    // make sure we queried the api
    expect(repo._queries).toHaveLength(1)
})
