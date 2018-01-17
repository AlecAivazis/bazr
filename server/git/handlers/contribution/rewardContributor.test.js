// local imports
import database, { migrateDb, cleanDb } from '~/server/database'
import GithubRepo from '~/server/git/client'
import rewardContributor from './rewardContributor'

// make sure we have a valid database to test against
beforeEach(migrateDb)
afterEach(cleanDb)

test('funds a transaction using resources from all eligible funds', async () => {
    const [projectId] = await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })
    const [userId] = await database('users').insert({ accountName: 'asdf' })
    const [fundId1] = await database('funds').insert({ name: 'test fund1', address: '12344' })
    const [fundId2] = await database('funds').insert({ name: 'test fund2', address: '12345' })

    // create a repo client we can spy on
    const repo = new GithubRepo('TestUser', 'repo1')

    // reward a random user
    await rewardContributor({
        userId,
        projectId,
        issues: [1]
    })

    // make sure there is a transaction from each fund
    expect(
        await database('transactions')
            .where({ recipientId: userId, project: projectId })
            .select('fund')
            .orderBy('id')
    ).toEqual([{ fund: fundId1 }, { fund: fundId2 }])
})

test('correctly computes the value of an issue', async () => {
    const [userId] = await database('users').insert({ accountName: 'asdf' })
    const [projectId] = await database('projects').insert({ repoId: 'test/repo', created_at: new Date() })

    // reward a random user
    await rewardContributor({
        userId,
        projectId,
        issues: [1]
    })

    // make sure we didn't record a new transaction
    const transaction = (await database('transactions')
        .where({ recipientId: userId })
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

    await rewardContributor({
        userId: recipientId,
        projectId,
        issues: [1]
    })

    // make sure we didn't record a new transaction (there should be 2)
    expect(
        (await database('transactions')
            .where({ recipientId })
            .count())[0]['count(*)']
    ).toEqual(1)
})

test('associates a transaction with an existing user', async () => {
    await database.batchInsert('users', [{ accountName: 'user' }, { accountName: 'asdf' }], 2)

    const [projectId] = await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })

    // reward a random user
    await rewardContributor({
        userId: 2,
        projectId,
        issues: [1]
    })

    // make sure we recorded a transaction
    expect(
        (await database('transactions')
            .where({ recipientId: 2 })
            .count())[0]['count(*)']
    ).toEqual(1)
})

test('creates records for PRs that close multiple transactions', async () => {
    const [recipientId] = await database('users').insert({ accountName: 'asdf' })
    const [projectId] = await database('projects').insert({ repoId: 'TestUser/repo1', created_at: new Date() })

    // reward a random user
    await rewardContributor({
        userId: recipientId,
        projectId,
        issues: [1, 2]
    })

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

    // reward a random user
    await rewardContributor({
        userId,
        projectId,
        issues: [1]
    })

    // make sure we created a project membership
    expect(
        (await database('project_membership')
            .where({ userId, projectId })
            .count())[0]['count(*)']
    ).toEqual(1)
})
