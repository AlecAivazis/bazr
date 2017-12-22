// @flow
// external imports
import * as React from 'react'
import { H3 } from 'quark-web'
import { Overlay } from '~/client/quark'

type Props = {}

const CreateFundOverlay = ({ ...unused }) => (
    <Overlay {...unused}>
        <H3>hello</H3>
    </Overlay>
)

export default CreateFundOverlay
