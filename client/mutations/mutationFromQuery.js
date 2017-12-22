// @flow
// external imports
import * as Relay from 'react-relay'

export default (mutation: any) => ({
    environment,
    input,
    variables,
    ...rest
}: {
    environment: Relay.Environment,
    input: { [key: string]: any },
    variables: { [key: string]: any }
} & Relay.MutationConfig<any>): void =>
    // commit the mutation to the environment with the given input
    Relay.commitMutation(environment, {
        mutation,
        variables: variables || { input },
        ...rest
    })
