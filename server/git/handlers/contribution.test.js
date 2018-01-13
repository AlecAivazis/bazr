// external imports
import moment from 'moment'
// local imports
import database, { migrateDb, cleanDb } from '../../database'
import recieveContribution, { relatedIssues, magicWords, rewardContributor } from './contribution'
import GithubRepo from '../client'
import webhook from './webhook'

describe('Git Integration', () => {
    describe('Merged Contributions', () => {
        beforeEach(migrateDb)
        afterEach(cleanDb)

        test('identifies each of the documented magic words', () => {
            for (const word of magicWords) {
                // compute the list of related queries
                const queries = relatedIssues(`the body of this PR ${word} #3, ${word} #2, ${word} #1`)

                // make sure we got the issue back
                expect(queries).toEqual([3, 2, 1])
            }
        })

        test("doesn't reward contributor if issue was already closed", async () => {
            const [recipientId] = await database('users').insert({ accountName: 'asdf' })
            await database('projects').insert({ repoId: 'TestUser/repo1' })

            // create a repo client we can spy on
            const repo = new GithubRepo('TestUser', 'repo1')
            // the issues to credit
            const issues = [1]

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
                        comments: {
                            edges: []
                        }
                    }
                }
            })

            // reward a random user
            await rewardContributor({
                contributor: 'asdf',
                repo,
                issues
            })

            // make sure we queried the api
            expect(repo._queries).toHaveLength(1)

            // make sure we did not record a transaction
            expect(
                (await database('transactions')
                    .where({ recipientId })
                    .count())[0]['count(*)']
            ).toEqual(0)
        })

        test('rewards contributor if PR was merged', async () => {
            const [recipientId] = await database('users').insert({ accountName: 'asdf' })
            await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })

            // create a repo client we can spy on
            const repo = new GithubRepo('TestUser', 'repo1')
            // the issues to credit
            const issues = [1]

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
                        comments: {
                            edges: []
                        }
                    }
                }
            })

            // reward a random user
            await rewardContributor({
                contributor: 'asdf',
                repo,
                issues
            })

            // make sure we queried the api
            expect(repo._queries).toHaveLength(1)

            // make sure we recorded a transaction
            expect(
                (await database('transactions')
                    .where({ recipientId })
                    .count())[0]['count(*)']
            ).toEqual(1)
        })

        test('does not reward contributor if PR was closed', async () => {
            const [recipientId] = await database('users').insert({ accountName: 'asdf' })

            // a repo to spy on
            const repo = new GithubRepo('test', 'repo')

            await recieveContribution(
                {
                    pull_request: {
                        merged: false,
                        repo: {
                            default_branch: 'master'
                        },
                        base: {
                            ref: 'foo'
                        },
                        user: {
                            login: 'asdf'
                        },
                        body: 'fixes #1'
                    }
                },
                { repo }
            )

            // make sure there were no requests
            expect(repo._queries).toHaveLength(0)

            // make sure we didn't record a new transaction
            expect(
                (await database('transactions')
                    .where({ recipientId })
                    .count())[0]['count(*)']
            ).toEqual(0)
        })

        test('rewards contributor if PR targetted default branch', async () => {
            const [recipientId] = await database('users').insert({ accountName: 'asdf' })
            await database('projects').insert({ repoId: 'test/repo', created_at: new Date() })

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
                        number: 1
                    },
                    comments: {
                        edges: []
                    }
                }
            })

            await recieveContribution(
                {
                    pull_request: {
                        merged: true,
                        repo: {
                            default_branch: 'master'
                        },
                        base: {
                            ref: 'foo'
                        },
                        user: {
                            login: 'asdf'
                        },
                        body: 'fixes #1'
                    }
                },
                { repo }
            )

            // make sure there were no requests
            expect(repo._queries).toHaveLength(1)

            // make sure we didn't record a new transaction
            expect(
                (await database('transactions')
                    .where({ recipientId })
                    .count())[0]['count(*)']
            ).toEqual(1)
        })

        test('does not reward contributor if PR targetted a non-default branch', async () => {
            const [recipientId] = await database('users').insert({ accountName: 'asdf' })

            // a repo to spy on
            const repo = new GithubRepo('test', 'repo')

            await recieveContribution(
                {
                    pull_request: {
                        merged: true,
                        repo: {
                            default_branch: 'master'
                        },
                        base: {
                            ref: 'foo'
                        },
                        user: {
                            login: 'asdf'
                        },
                        body: 'fixes #1'
                    }
                },
                { repo }
            )

            // make sure there were no requests
            expect(repo._queries).toHaveLength(0)

            // make sure we didn't record a new transaction
            expect(
                (await database('transactions')
                    .where({ recipientId })
                    .count())[0]['count(*)']
            ).toEqual(0)
        })

        test('correctly computes the value of an issue', async () => {
            const [recipientId] = await database('users').insert({ accountName: 'asdf' })
            await database('projects').insert({ repoId: 'test/repo', created_at: new Date() })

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
            })

            await recieveContribution(
                {
                    pull_request: {
                        merged: true,
                        repo: {
                            default_branch: 'master'
                        },
                        base: {
                            ref: 'foo'
                        },
                        user: {
                            login: 'asdf'
                        },
                        body: 'fixes #1'
                    }
                },
                { repo }
            )

            // make sure there were no requests
            expect(repo._queries).toHaveLength(1)

            // make sure we didn't record a new transaction
            const transaction = (await database('transactions')
                .where({ recipientId })
                .select('amount')
                .count())[0]

            // make sure we recorded a transaction
            expect(transaction['count(*)']).toEqual(1)
            // whos amount is what we expect
            expect(transaction.amount).toBeGreaterThan(0)
        })

        test("does not reward a contribution for an issue that's already recorded", async () => {
            const [recipientId] = await database('users').insert({ accountName: 'asdf' })
            const [projectId] = await database('projects').insert({ repoId: 'test/repo', created_at: new Date() })
            await database('transactions').insert({
                project: projectId,
                issueNumber: 1,
                amount: 1,
                recipientId
            })

            // a repo to spy on
            const repo = new GithubRepo('test', 'repo')

            await recieveContribution(
                {
                    pull_request: {
                        merged: false,
                        repo: {
                            default_branch: 'master'
                        },
                        base: {
                            ref: 'foo'
                        },
                        user: {
                            login: 'asdf'
                        },
                        body: 'fixes #1'
                    }
                },
                { repo }
            )

            // make sure there were no requests
            expect(repo._queries).toHaveLength(0)

            // make sure we didn't record a new transaction (there should be 2)
            expect(
                (await database('transactions')
                    .where({ recipientId })
                    .count())[0]['count(*)']
            ).toEqual(1)
        })

        test("does not reward a contribution for an issue that's older than the project", async () => {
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
            })

            await recieveContribution(
                {
                    pull_request: {
                        merged: false,
                        repo: {
                            default_branch: 'master'
                        },
                        base: {
                            ref: 'foo'
                        },
                        user: {
                            login: 'asdf'
                        },
                        body: 'fixes #1'
                    }
                },
                { repo }
            )

            // make sure there were no requests
            expect(repo._queries).toHaveLength(0)

            // make sure we didn't record a new transaction (there should be 2)
            expect(
                (await database('transactions')
                    .where({ recipientId })
                    .count())[0]['count(*)']
            ).toEqual(0)
        })

        test('assocaites a transaction with an existing user', async () => {
            await database.batchInsert('users', [{ accountName: 'user' }, { accountName: 'asdf' }], 2)

            await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })

            // create a repo client we can spy on
            const repo = new GithubRepo('TestUser', 'repo1')
            // the issues to credit
            const issues = [1]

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
                        comments: {
                            edges: []
                        }
                    }
                }
            })

            // reward a random user
            await rewardContributor({
                contributor: 'asdf',
                repo,
                issues
            })

            // make sure we queried the api
            expect(repo._queries).toHaveLength(1)

            // make sure we recorded a transaction
            expect(
                (await database('transactions')
                    .where({ recipientId: 2 })
                    .count())[0]['count(*)']
            ).toEqual(1)
        })

        test('adds a record to the user table for the first contribution', async () => {
            await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })

            // create a repo client we can spy on
            const repo = new GithubRepo('TestUser', 'repo1')
            // the issues to credit
            const issues = [1]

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
                        comments: {
                            edges: []
                        }
                    }
                }
            })

            // reward a random user
            await rewardContributor({
                contributor: 'asdf',
                repo,
                issues
            })

            // make sure we queried the api
            expect(repo._queries).toHaveLength(1)

            // make sure we created a user
            expect(
                (await database('users')
                    .where({ accountName: 'asdf' })
                    .count())[0]['count(*)']
            ).toEqual(1)
        })

        test('creates records for PRs that close multiple transactions', async () => {
            const [recipientId] = await database('users').insert({ accountName: 'asdf' })
            await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })

            // create a repo client we can spy on
            const repo = new GithubRepo('TestUser', 'repo1')
            // the issues to credit
            const issues = [1, 2]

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
                        comments: {
                            edges: []
                        }
                    }
                }
            })

            repo.mockQuery({
                query: `
                    issue(number: 2) {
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
                        number: 2,
                        comments: {
                            edges: []
                        }
                    }
                }
            })

            // reward a random user
            await rewardContributor({
                contributor: 'asdf',
                repo,
                issues
            })

            // make sure we queried the api
            expect(repo._queries).toHaveLength(2)

            // make sure we recorded a transaction
            expect(
                (await database('transactions')
                    .where({ recipientId })
                    .count())[0]['count(*)']
            ).toEqual(2)
        })

        test('adds a project membership record to match the transaction', async () => {
            const [projectId] = await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })
            const [userId] = await database('users').insert({ accountName: 'asdf' })

            // create a repo client we can spy on
            const repo = new GithubRepo('TestUser', 'repo1')
            // the issues to credit
            const issues = [1]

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
                        comments: {
                            edges: []
                        }
                    }
                }
            })

            // reward a random user
            await rewardContributor({
                contributor: 'asdf',
                repo,
                issues
            })

            // make sure we queried the api
            expect(repo._queries).toHaveLength(1)

            // make sure we created a project membership
            expect(
                (await database('project_membership')
                    .where({ userId, projectId })
                    .count())[0]['count(*)']
            ).toEqual(1)
        })

        test('funds a transaction using resources from all eligible funds', async () => {
            const [projectId] = await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })
            const [userId] = await database('users').insert({ accountName: 'asdf' })
            const [fundId] = await database('funds').insert({ name: 'test fund', address: '1234' })

            // create a repo client we can spy on
            const repo = new GithubRepo('TestUser', 'repo1')
            // the issues to credit
            const issues = [1]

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
                        comments: {
                            edges: []
                        }
                    }
                }
            })

            // reward a random user
            await rewardContributor({
                contributor: 'asdf',
                repo,
                issues
            })

            // make sure the transaction we registered points to the
            epxect(true).toBeFalsy()
        })
    })
})
