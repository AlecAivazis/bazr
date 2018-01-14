test('filters out closed issues', async () => {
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

    // make sure we queried the api
    expect(
        await _filterIssues({
            repo,
            issues
        })
    ).toEqual([])
})

test('rewards contributor if PR was merged', async () => {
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
    await _filterIssues({
        contributor: 1,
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
