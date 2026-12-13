"use client";
import { useEffect } from "react";
import { cart } from "./cart";

export default function ClearCart() {
  useEffect(() => { cart.clear(); sessionStorage.removeItem("kd_checkout_form"); }, []);
  return null;
}
