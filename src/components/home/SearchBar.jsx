/**
 * SearchBar Component
 * Text search for the open catalog tab
 *
 * Props:
 * @param {string} value - Current search value
 * @param {Function} onChange - Callback when search changes
 * @param {string} placeholder - Also the input's accessible name
 */
import { Search } from 'react-bootstrap-icons';

export default function SearchBar({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-600 pointer-events-none" aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full pl-10 pr-4 py-2 border border-gray-400 bg-gray-100 text-gray-900 placeholder-gray-600 hover:border-gray-600 focus:border-appverse-black focus:bg-white transition-colors rounded-full"
      />
    </div>
  );
}
