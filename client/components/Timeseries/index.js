// @flow
// external imports
import * as React from 'react'
import { Flex, Text, Measure } from 'quark-web'
import moment from 'moment'
import BigNumber from 'bignumber.js'
// local imports
import styles from './styles'

type TimeseriesDataPoint = {
    value: BigNumber,
    time: moment
}

type Props = {
    data: TimeseriesDataPoint[],
    mapValue: BigNumber => BigNumber,
    style: { [key: string]: any }
}

const Timeseries = ({ data: rawData, mapValue = val => val, style }: Props) => (
    <Measure>
        {({ measureRef, height, width }) => {
            // if we haven't measured anything yet
            if (width === -1) {
                // leave an element behind we can measure before rendering any content
                return <svg style={{ ...styles.container, ...style }} ref={measureRef} />
            }

            // transform the data to fit the graph
            let data = rawData.map(point => ({
                // apply the initial transforms defined the user (they're not aware of our placement algorithm so they come first)
                value: mapValue(point.value, point.time),
                time: point.time.unix()
            }))

            // the horizontal scale of the timeseries (pixels per unit time)
            // base the scaling off of the user's intended data
            const horizontalScale = width / (data[data.length - 1].time - data[0].time)
            const verticalScale = (height - 20) / Math.max(...data.map(point => point.value))

            // first thing to do is shift the timeline and convert to x/y coordinates
            data = data
                .map((point, i) => ({
                    y: point.value,
                    x: point.time - data[0].time
                }))
                // scale the data points appropriately
                .map((point, i) => ({
                    y: verticalScale * point.y,
                    // make sure it starts at the far left, otherwise scale it appropriately
                    x: horizontalScale * point.x
                }))

            // the global transform puts 0,0 in the lower left corner
            return (
                <svg style={{ ...styles.container, ...style }} ref={measureRef} transform="scale(1,-1)">
                    <defs>
                        <linearGradient id="timeseries_fill" x1="0" x2="0" y1="0" y2="1">
                            <stop offset={0} stopColor="white" stopOpacity={0} />
                            <stop offset={0.9} stopColor="#5602FF" stopOpacity={0.13} />
                        </linearGradient>
                    </defs>
                    {/* wait for the size to be calculated first */}
                    {width !== -1 && (
                        <React.Fragment>
                            {/* the actual line */}
                            <path
                                d={data.map((point, i) => `${i === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')}
                                stroke="#BFB5F2"
                                width={1.5}
                                fill="none"
                            />
                            {/* the gradient filling below the line */}
                            <polygon
                                points={`${data[data.length - 1].x},0 0,0 ${data
                                    .map(point => `${point.x},${point.y}`)
                                    .join(' ')}`}
                                fill="url(#timeseries_fill)"
                            />
                        </React.Fragment>
                    )}
                </svg>
            )
        }}
    </Measure>
)

export default Timeseries
