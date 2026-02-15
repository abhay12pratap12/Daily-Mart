import React, { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { initializeAuth } from '../store/authSlice'

const AuthInitializer = ({ children }) => {
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(initializeAuth())
  }, [dispatch])

  return <>{children}</>
}

export default AuthInitializer
