"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";
import { InputGroup } from "./input-group";

/** Password field with a button to read what was typed. */
export function PasswordInput(props: Omit<ComponentProps<typeof Input>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <InputGroup>
      <Input {...props} type={visible ? "text" : "password"} />
      <Button
        variant="ghost"
        size="icon"
        aria-label="Show password"
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff /> : <Eye />}
      </Button>
    </InputGroup>
  );
}
