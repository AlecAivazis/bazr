// @flow
// external imports
import React from 'react'
import { Card, ClickAway } from 'quark-web'
// local imports
import { Portal } from '~/client/quark'
import styles from './styles'

const Overlay = ({ toggle, visible, ...unused }) =>
    visible ? (
        <Portal id="overlay" style={styles.container}>
            <ClickAway onClick={toggle}>
                <div style={styles.content}>
                    <div>hello</div>
                    <div>hello</div>
                    <div>hello</div>
                    <div>hello</div>
                </div>
            </ClickAway>
        </Portal>
    ) : null

export default Overlay
