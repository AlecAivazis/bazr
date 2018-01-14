// filterIssues performs the necessary checks to verify that an issue submission isn't malicious
export defualt async ({ repo, issues: issueIds }) => {
    // QUESTION: do we reward a subset of these issues? Is one issue out of these indication
    //           something funky is going on? If we allow PRs to partially reward, do we store
    //           some reference to the closed issue so we can resole it later?

    // get the information required from the project
    const [project] = await database('projects')
        .where({ repoID: `${repo._owner}/${repo._repo}` })
        .select('created_at', 'id')

    // if we don't recognize the project
    if (!project) {
        // something is wrong (how did we get the hook?) '
        return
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
    return [issues.filter(issue => moment(issue.closedAt).isAfter(project.created_at)), project]
}
