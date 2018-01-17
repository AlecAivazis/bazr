// local imports
import validatePR from './validatePR'

test('is not valid if PR was closed', async () => {
    expect(
        validatePR({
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
        })
    ).toBeFalsy()
})

test('is valid if PR targetted default branch', async () => {
    expect(
        validatePR({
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
        })
    ).toBeFalsy()
})

test('does not reward contributor if PR targetted a non-default branch', async () => {
    expect(
        validatePR({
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
        })
    ).toBeFalsy()
})
