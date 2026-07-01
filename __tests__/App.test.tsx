/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('@maplibre/maplibre-react-native', () => {
  const MockReact = require('react');
  const {View} = require('react-native');
  const MockComponent = ({children}: {children?: React.ReactNode}) =>
    MockReact.createElement(View, null, children);

  return {
    Camera: MockComponent,
    GeoJSONSource: MockComponent,
    Layer: MockComponent,
    Map: MockComponent,
  };
});

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
