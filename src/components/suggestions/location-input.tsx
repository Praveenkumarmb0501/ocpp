'use client';

import usePlacesAutocomplete, { getGeocode, getLatLng } from 'use-places-autocomplete';
import { Input } from '@/components/ui/input';
import { FormControl } from '@/components/ui/form';
import { ControllerRenderProps } from 'react-hook-form';

interface LocationInputProps {
  field: ControllerRenderProps<any, string>;
  placeholder: string;
}

export function LocationInput({ field, placeholder }: LocationInputProps) {
  const {
    ready,
    value,
    suggestions: { status, data },
    setValue,
    clearSuggestions,
  } = usePlacesAutocomplete({
    requestOptions: {},
    debounce: 300,
  });

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
    field.onChange(e.target.value);
  };

  const handleSelect =
    ({ description }: { description: string }) =>
    () => {
      setValue(description, false);
      clearSuggestions();
      field.onChange(description);
    };

  const renderSuggestions = () =>
    data.map((suggestion) => {
      const {
        place_id,
        structured_formatting: { main_text, secondary_text },
      } = suggestion;

      return (
        <li
          key={place_id}
          onClick={handleSelect(suggestion)}
          className="p-2 hover:bg-accent cursor-pointer"
        >
          <strong>{main_text}</strong> <small>{secondary_text}</small>
        </li>
      );
    });

  return (
    <div className="relative">
      <FormControl>
        <Input
          {...field}
          value={value}
          onChange={handleInput}
          disabled={!ready}
          placeholder={placeholder}
          autoComplete="off"
        />
      </FormControl>
      {status === 'OK' && (
        <ul className="absolute z-10 w-full mt-1 bg-card border rounded-md shadow-lg">
          {renderSuggestions()}
        </ul>
      )}
    </div>
  );
}
