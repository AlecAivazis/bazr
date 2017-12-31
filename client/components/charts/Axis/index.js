// @flow
// external imports
import * as React from 'react'
import PropTypes from 'prop-types'

type Props = {
    children: string[]
}

const Axis = ({ children }: Props) => (
    <React.Fragment>
        {children.map((entry, i) => (
            <text textAnchor="left" x={10} y={20}>
                {entry}
            </text>
        ))}
    </React.Fragment>
)

Axis.contextTypes = {
    width: PropTypes.number,
    height: PropTypes.number
}

export default Axis
