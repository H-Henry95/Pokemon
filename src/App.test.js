import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the Cardex heading', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Cardex' })).toBeInTheDocument();
});
