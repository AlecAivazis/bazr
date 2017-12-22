// external imports
import React from 'react'
import { App } from 'quark-web'
import { Switch, Route, Redirect } from 'react-router-dom'
import { View } from 'react-native-web'
// local imports
import './reset.css'
import styles from './styles'
import AppBar from './AppBar'
import { ProjectList, ProjectDetails, FundList, Settings, Graphiql, ManageProjects } from '..'

const Root = ({ githubToken }) => (
    <App style={styles.container}>
        <AppBar />
        <View style={styles.content}>
            <Switch>
                <Route
                    path="/"
                    exact
                    render={matchProps => <Redirect to={`/projects${matchProps.location.search}`} />}
                />
                <Route path="/projects/register" component={ManageProjects} />
                <Route path="/projects" component={ProjectList} />
                <Route path="/funds" component={FundList} />
                <Route path="/settings" component={Settings} />
                <Route path="/:owner/:name" component={ProjectDetails} />
                <Route path="/graphiql" render={() => <Graphiql githubToken={githubToken} />} />
            </Switch>
        </View>
    </App>
)

export default Root
